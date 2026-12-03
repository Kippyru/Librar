package com.dsf.librar.service;

import com.dsf.librar.dto.request.ProductBulkPriceUpdateRequestDto;
import com.dsf.librar.dto.request.ProductRequestDto;
import com.dsf.librar.dto.response.PosProductResponseDto;
import com.dsf.librar.dto.response.ProductResponseDto;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

public interface ProductService {
    void importExcel(MultipartFile file);
    void createProduct(ProductRequestDto productRequestDto);
    List<ProductResponseDto> listProducts(boolean active);
    ProductResponseDto getProductById(Long id);
    List<ProductResponseDto> search(String query);
    void updateProduct(Long id, ProductRequestDto productRequestDto);
    void deleteProduct(Long id);
    void restoreProducts(Long id);
    void updatePrices(ProductBulkPriceUpdateRequestDto dto);
    List<PosProductResponseDto> searchForPos(String query);
}