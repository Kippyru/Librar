package com.dsf.librar.service.impl;

import com.dsf.librar.dto.request.SaleRequestDto;
import com.dsf.librar.dto.response.SaleResponseDto;
import com.dsf.librar.dto.response.UserResponseDto;
import com.dsf.librar.entity.*;
import com.dsf.librar.enums.*;
import com.dsf.librar.mapper.SaleMapper;
import com.dsf.librar.repository.*;
import com.dsf.librar.service.SaleService;
import com.dsf.librar.service.TaxResolverService;
import com.dsf.librar.service.UserService;
import com.dsf.librar.util.PriceCalculator;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import com.dsf.librar.dto.request.SaleDetailRequestDto;
import com.dsf.librar.entity.StockSucursal;
import com.dsf.librar.repository.StockSucursalRepository;

import java.util.Map;
import java.util.TreeMap;
import java.util.stream.Collectors;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class SaleServiceImpl implements SaleService {

    private final SaleRepository saleRepository;
    private final UserRepository userRepository;
    private final SucursalRepository sucursalRepository;
    private final CashRegisterRepository cashRegisterRepository;
    private final ProductRepository productRepository;
    private final CashMovementRepository cashMovementRepository;
    private final SaleMapper saleMapper;
    private final TaxResolverService taxResolverService;
    private final StockSucursalRepository stockSucursalRepository;
    //private final UserService userService;


    @Override
    @Transactional
    public SaleResponseDto register(SaleRequestDto request) {

        /* si la forma de obtener el usuario por jwt no anda, usar esta y descomentar el UserService
        // Obtener al usuario autenticado desde SecurityContext
        UserResponseDto authenticatedUser = userService.getMe();

        User user = userRepository.findByUsername(authenticatedUser.getUsername())
                .orElseThrow(() ->
                        new IllegalArgumentException("Usuario no encontrado"));
        */
        String username = SecurityContextHolder
                .getContext()
                .getAuthentication()
                .getName();

        User user = userRepository.findByUsername(username)
                .orElseThrow(() ->
                        new IllegalArgumentException("Usuario no encontrado"));

        if (!Boolean.TRUE.equals(user.getActive())) {
            throw new IllegalStateException("El usuario está inactivo");
        }

        // La sucursal se obtiene del usuario autenticado, no del request
        Sucursal sucursal = user.getSucursal();

        if (sucursal == null) {
            throw new IllegalStateException(
                    "El usuario no tiene una sucursal asignada y no puede registrar ventas");
        }

        if (!Boolean.TRUE.equals(sucursal.getActive())) {
            throw new IllegalStateException("La sucursal está inactiva");
        }

        // Si mantenemos sucursalId en el DTO, verificamos que coincida.
        if (!sucursal.getId().equals(request.sucursalId())) {
            throw new IllegalArgumentException(
                    "No podés registrar ventas en otra sucursal");
        }

        CashRegister cashRegister = cashRegisterRepository.findById(request.cashRegisterId())
                .orElseThrow(() ->
                        new IllegalArgumentException("Caja no encontrada"));

        // La caja debe estar abierta explícitamente
        if (cashRegister.getStatus() != CashRegisterStatus.OPEN) {
            throw new IllegalStateException(
                    "No se puede registrar una venta: la caja no está abierta");
        }

        // La caja debe pertenecer a la sucursal del usuario
        if (!cashRegister.getSucursal().getId().equals(sucursal.getId())) {
            throw new IllegalArgumentException(
                    "La caja no pertenece a la sucursal del usuario autenticado");
        }

        // Initialize sale
        Sale sale = new Sale();
        sale.setUser(user);
        sale.setSucursal(sucursal);
        sale.setCashRegister(cashRegister);
        sale.setPaymentMethod(request.paymentMethod());
        sale.setCreatedAt(LocalDateTime.now());
        sale.setStatus(SaleStatus.COMPLETED);

        // Taxes: one context per sale (2 queries), then each product is resolved in memory
        TaxResolverService.TaxContext taxContext =
                taxResolverService.context(TaxOperation.SALE, LocalDate.now());

        // totalAmount = what the customer pays (taxes included)
        BigDecimal totalAmount = BigDecimal.ZERO;
        BigDecimal totalTax = BigDecimal.ZERO;

        // Process details and calculate everything server-side using database prices
        for (var detailRequest : request.details()) {

            Product product = productRepository.findById(detailRequest.productId())
                    .orElseThrow(() ->
                            new IllegalArgumentException(
                                    "Producto no encontrado: "
                                            + detailRequest.productId()));

            if (!Boolean.TRUE.equals(product.getActive())) {
                throw new IllegalStateException(
                        "El producto está dado de baja: " + product.getName());
            }

            Long categoryId = product.getCategory() != null
                    ? product.getCategory().getId()
                    : null;

            BigDecimal taxRate = PriceCalculator.totalRate(
                    taxResolverService.resolve(taxContext, product.getId(), categoryId));

            BigDecimal quantity = BigDecimal.valueOf(detailRequest.quantity());
            BigDecimal netUnitPrice = product.getSellingPrice();
            BigDecimal finalUnitPrice = PriceCalculator.finalUnitPrice(netUnitPrice, taxRate);

            // Stock validation and subtraction will be added later
            BigDecimal subtotal = finalUnitPrice.multiply(quantity);
            BigDecimal taxAmount = subtotal.subtract(netUnitPrice.multiply(quantity));

            totalAmount = totalAmount.add(subtotal);
            totalTax = totalTax.add(taxAmount);

            SaleDetail detail = new SaleDetail();
            detail.setProduct(product);
            detail.setQuantity(detailRequest.quantity());
            detail.setUnitPrice(netUnitPrice);   // net price, as before
            detail.setTaxRate(taxRate);          // snapshot: later rate changes don't alter this sale
            detail.setTaxAmount(taxAmount);
            detail.setSubtotal(subtotal);        // line total, taxes included

            sale.addDetail(detail);
        }

        sale.setTotalAmount(totalAmount);
        sale.setTaxAmount(totalTax);

        // Validate and associate payments
        BigDecimal totalPayments = BigDecimal.ZERO;
        BigDecimal cashAmount = BigDecimal.ZERO;
        java.util.Set<PaymentMethod> paymentMethods =
                new java.util.HashSet<>();

        for (var paymentRequest : request.payments()) {

            PaymentMethod method = paymentRequest.paymentMethod();
            BigDecimal amount = paymentRequest.amount();

            if (method == PaymentMethod.MIXTO) {
                throw new IllegalArgumentException(
                        "MIXTO no puede utilizarse como medio de pago individual");
            }

            if (amount == null || amount.compareTo(BigDecimal.ZERO) <= 0) {
                throw new IllegalArgumentException(
                        "El importe de cada pago debe ser mayor que cero");
            }

            totalPayments = totalPayments.add(amount);
            paymentMethods.add(method);

            if (method == PaymentMethod.EFECTIVO) {
                cashAmount = cashAmount.add(amount);
            }

            SalePayment payment = new SalePayment();
            payment.setPaymentMethod(method);
            payment.setAmount(amount);

            // Sets the relationship on both sides
            sale.addPayment(payment);
        }

        // The payments must cover the entire sale
        if (totalPayments.compareTo(totalAmount) != 0) {
            throw new IllegalArgumentException(
                    "La suma de los pagos debe coincidir con el total de la venta ("
                            + totalAmount + "). Actualizá los precios e intentá de nuevo");
        }

        // Validate the overall payment method
        if (request.paymentMethod() == PaymentMethod.MIXTO) {

            if (paymentMethods.size() < 2) {
                throw new IllegalArgumentException(
                        "Una venta mixta requiere al menos dos medios de pago diferentes");
            }

        } else {

            if (request.payments().size() != 1
                    || !paymentMethods.contains(request.paymentMethod())) {
                throw new IllegalArgumentException(
                        "El medio de pago general debe coincidir con el único pago registrado");
            }
        }

        // Validate and decrease stock before persisting the sale
        decreaseStock(sucursal.getId(), request.details());

        // Save sale, details and payments through Cascade
        Sale savedSale = saleRepository.save(sale);

        // Register only physical cash received
        if (cashAmount.compareTo(BigDecimal.ZERO) > 0) {

            CashMovement cashIn = new CashMovement();
            cashIn.setCashRegister(cashRegister);
            cashIn.setType(CashMovementType.CASH_IN);
            cashIn.setReason(CashMovementReason.SALE);
            cashIn.setAmount(cashAmount);
            cashIn.setDescription("Venta #" + savedSale.getId());
            cashIn.setOccurredAt(LocalDateTime.now());

            cashMovementRepository.save(cashIn);
        }

        return saleMapper.toDto(savedSale);
    }

    private void decreaseStock(
            Long sucursalId,
            List<SaleDetailRequestDto> details
    ) {
        Map<Long, Integer> quantitiesByProduct = details.stream()
                .collect(Collectors.groupingBy(
                        SaleDetailRequestDto::productId,
                        TreeMap::new,
                        Collectors.summingInt(SaleDetailRequestDto::quantity)
                ));

        for (Map.Entry<Long, Integer> entry : quantitiesByProduct.entrySet()) {

            Long productId = entry.getKey();
            Integer quantity = entry.getValue();

            StockSucursal stock = stockSucursalRepository
                    .findForUpdate(productId, sucursalId)
                    .orElseThrow(() -> new IllegalStateException(
                            "No existe stock para el producto " + productId
                    ));

            Integer availableStock = stock.getAmount();

            if (availableStock == null || availableStock < quantity) {
                throw new IllegalStateException(
                        "Stock insuficiente para el producto "
                                + productId
                                + ". Disponible: "
                                + availableStock
                                + ", solicitado: "
                                + quantity
                );
            }

            stock.setAmount(availableStock - quantity);
        }
    }


    @Override
    @Transactional(readOnly = true)
    public SaleResponseDto getById(Long id) {
        Sale sale = saleRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Venta no encontrada"));
        return saleMapper.toDto(sale);
    }

    @Override
    @Transactional(readOnly = true)
    public List<SaleResponseDto> listBySucursal(Long sucursalId) {
        // Soon, for findBySucursalId in SaleRepository
        return List.of();
    }

    @Override
    @Transactional
    public SaleResponseDto cancel(Long id) {
        return null;
    }
}