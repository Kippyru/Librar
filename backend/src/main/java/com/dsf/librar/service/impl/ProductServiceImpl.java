package com.dsf.librar.service.impl;

import com.dsf.librar.dto.request.ProductBulkPriceUpdateRequestDto;
import com.dsf.librar.dto.request.ProductPriceUpdateRequestDto;
import com.dsf.librar.dto.request.ProductRequestDto;
import com.dsf.librar.dto.response.PosProductResponseDto;
import com.dsf.librar.dto.response.ProductResponseDto;
import com.dsf.librar.entity.*;
import com.dsf.librar.enums.TaxOperation;
import com.dsf.librar.mapper.ProductMapper;
import com.dsf.librar.repository.*;
import com.dsf.librar.service.ProductService;
import com.dsf.librar.service.TaxResolverService;
import com.dsf.librar.util.PriceCalculator;
import jakarta.persistence.EntityNotFoundException;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import org.apache.poi.ss.usermodel.*;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.InputStream;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class ProductServiceImpl implements ProductService {

    private final ProductRepository productRepository;
    private final ProductMapper productMapper;
    private final CategoryRepository categoryRepository;
    private final SupplierRepository supplierRepository;
    private final TaxResolverService taxResolverService;
    private final SucursalRepository sucursalRepository;
    private final StockSucursalRepository stockSucursalRepository;
    private final UserRepository userRepository;

    @Transactional
    @Override
    public void importExcel(MultipartFile file) {
        try (InputStream is = file.getInputStream();
             Workbook workbook = new XSSFWorkbook(is)) {

            // takes the FIRST excel page
            Sheet sheet = workbook.getSheetAt(0);
            List<Product> products = new ArrayList<>();

            for (Row row : sheet) {
                // when it reads the first row, it skips it
                if (row.getRowNum() == 0) {
                    continue;
                }

                Product product = new Product();

                // column map: A=Código, B=Nombre, C=PrecioCompra, D=PrecioVenta, E=StockMinimo
                // if the C/B/E cell is/are empty, we automatically assign 0 to it.

                product.setBarcode(getStringValue(row.getCell(0)));
                product.setName(getStringValue(row.getCell(1)));
                product.setPurchasePrice(getBigDecimalValue(row.getCell(2)));
                product.setSellingPrice(getBigDecimalValue(row.getCell(3)));
                product.setMinimumStock(getNumericValue(row.getCell(4)).intValue());

                product.setActive(true);
                products.add(product);
            }

            // saving in batch
            List<Product> savedProducts = productRepository.saveAll(products);
            initializeStockForActiveSucursales(savedProducts);

        } catch (Exception e) {
            throw new RuntimeException("Error procesando el Excel: " + e.getMessage());
        }
    }

    // --- Métodos Helper para evitar NullPointerExceptions y problemas de formato de POI ---

    private String getStringValue(Cell cell) {
        if (cell == null) return null;
        if (cell.getCellType() == CellType.STRING) return cell.getStringCellValue();
        if (cell.getCellType() == CellType.NUMERIC) return String.valueOf((long) cell.getNumericCellValue());
        return null;
    }

    private BigDecimal getBigDecimalValue(Cell cell) {
        if (cell == null || cell.getCellType() != CellType.NUMERIC) return BigDecimal.ZERO;
        return BigDecimal.valueOf(cell.getNumericCellValue());
    }

    private Double getNumericValue(Cell cell) {
        if (cell == null || cell.getCellType() != CellType.NUMERIC) return 0.0;
        return cell.getNumericCellValue();
    }

    @Override
    @Transactional
    public void createProduct(ProductRequestDto dto) {

        if (dto.getBarcode() != null && productRepository.existsByBarcode(dto.getBarcode())) {
            throw new IllegalStateException("Ya existe un producto con ese código de barras");
        }

        Category category = categoryRepository.findById(dto.getCategory())
                .orElseThrow(() -> new RuntimeException("Categoría no encontrada"));

        Supplier supplier = supplierRepository.findById(dto.getSupplier())
                .orElseThrow(() -> new RuntimeException("Proveedor no encontrado"));

        Product product = productMapper.toEntity(dto);
        product.setCategory(category);
        product.setSupplier(supplier);

        Product saved = productRepository.save(product);
        initializeStockForActiveSucursales(List.of(saved));
    }

    private void initializeStockForActiveSucursales(List<Product> products) {
        if (products.isEmpty()) return;

        List<Sucursal> activeSucursales = sucursalRepository.findAllByActiveTrue();
        if (activeSucursales.isEmpty()) return;

        List<StockSucursal> initialStocks = new ArrayList<>(products.size() * activeSucursales.size());

        for (Product product : products) {
            for (Sucursal sucursal : activeSucursales) {
                StockSucursal stock = new StockSucursal();
                stock.setProduct(product);
                stock.setSucursal(sucursal);
                stock.setAmount(0);
                initialStocks.add(stock);
            }
        }

        stockSucursalRepository.saveAll(initialStocks);
    }

    @Override
    public List<ProductResponseDto> listProducts(boolean active) {
        return productMapper.listProduct(
                productRepository.findAllByActiveOrderByNameAsc(active)
        );
    }

    @Override
    public ProductResponseDto getProductById(Long id) {
        Product product = productRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Product not found"));
        return productMapper.toDto(product);
    }

    @Override
    @Transactional
    public List<ProductResponseDto> search(String query) {
        List<Product> products =
                productRepository.search(query);

        return productMapper.listProduct(products);
    }

    @Override
    @Transactional
    public void updateProduct(Long id, ProductRequestDto dto) {

        Product product = productRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Product not found"));

        productMapper.updateProduct(dto, product);

        if (dto.getCategory() != null) {
            Category category = categoryRepository.findById(dto.getCategory())
                    .orElseThrow(() -> new RuntimeException("Category not found"));

            product.setCategory(category);
        }

        if (dto.getSupplier() != null) {
            Supplier supplier = supplierRepository.findById(dto.getSupplier())
                    .orElseThrow(() -> new RuntimeException("Supplier not found"));

            product.setSupplier(supplier);
        }
    }

    @Override
    public void deleteProduct(Long id) {
        Product product = productRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Product not found"));
        product.setActive(false);
        productRepository.save(product);
    }

    // restore sin query nativa: valida que exista y usa dirty checking
    @Override
    @Transactional
    public void restoreProducts(Long id) {
        Product product = productRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Product not found"));
        product.setActive(true);
    }

    @Override
    @Transactional
    public void updatePrices(ProductBulkPriceUpdateRequestDto dto) {

        Map<Long, ProductPriceUpdateRequestDto> updatesById = dto.items()
                .stream()
                .collect(Collectors.toMap(
                        ProductPriceUpdateRequestDto::id,
                        Function.identity(),
                        (first, duplicate) -> {
                            throw new IllegalArgumentException(
                                    "El producto " + first.id() + " está repetido en la lista"
                            );
                        }
                ));

        // Una sola query para traer todos los productos activos
        List<Product> products = productRepository.findAllByIdInAndActiveTrue(updatesById.keySet());

        if (products.size() != updatesById.size()) {
            Set<Long> found = products.stream()
                    .map(Product::getId)
                    .collect(Collectors.toSet());

            List<Long> missing = updatesById.keySet()
                    .stream()
                    .filter(id -> !found.contains(id))
                    .sorted()
                    .toList();

            throw new EntityNotFoundException(
                    "No se encontraron productos activos con ID: " + missing
            );
        }

        // Dirty checking: Hibernate hace los UPDATE al commit, todo o nada.
        products.forEach(product -> {
            ProductPriceUpdateRequestDto update = updatesById.get(product.getId());

            product.setPurchasePrice(
                    update.purchasePrice().setScale(2, RoundingMode.HALF_UP)
            );
            product.setSellingPrice(
                    update.sellingPrice().setScale(2, RoundingMode.HALF_UP)
            );
        });
    }

    @Override
    @Transactional
    public List<PosProductResponseDto> searchForPos(String query) {

        String username = SecurityContextHolder.getContext()
                .getAuthentication()
                .getName();

        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new EntityNotFoundException(
                        "Usuario autenticado no encontrado"
                ));

        if (user.getSucursal() == null) {
            throw new IllegalStateException(
                    "El usuario no tiene una sucursal asignada"
            );
        }

        Long sucursalId = user.getSucursal().getId();

        List<Product> products = (query == null || query.isBlank())
                ? productRepository.findAllByActiveOrderByNameAsc(true)
                : productRepository.search(query.trim());

        if (products.isEmpty()) {
            return List.of();
        }

        List<Long> productIds = products.stream()
                .map(Product::getId)
                .toList();

        Map<Long, Integer> stockByProductId =
                stockSucursalRepository
                        .findAllBySucursal_IdAndProduct_IdIn(
                                sucursalId,
                                productIds
                        )
                        .stream()
                        .collect(Collectors.toMap(
                                stock -> stock.getProduct().getId(),
                                stock -> stock.getAmount() != null
                                        ? stock.getAmount()
                                        : 0
                        ));

        TaxResolverService.TaxContext taxContext =
                taxResolverService.context(
                        TaxOperation.SALE,
                        LocalDate.now()
                );

        return products.stream()
                .map(product -> {

                    Long categoryId = product.getCategory() != null
                            ? product.getCategory().getId()
                            : null;

                    BigDecimal taxRate = PriceCalculator.totalRate(
                            taxResolverService.resolve(
                                    taxContext,
                                    product.getId(),
                                    categoryId
                            )
                    );

                    return new PosProductResponseDto(
                            product.getId(),
                            product.getBarcode(),
                            product.getName(),
                            product.getSellingPrice(),
                            taxRate,
                            PriceCalculator.finalUnitPrice(
                                    product.getSellingPrice(),
                                    taxRate
                            ),
                            stockByProductId.getOrDefault(
                                    product.getId(),
                                    0
                            )
                    );
                })
                .toList();
    }
}