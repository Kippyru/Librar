package com.dsf.librar.repository;

import com.dsf.librar.entity.Product;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;

@Repository
public interface ProductRepository extends JpaRepository<Product, Long> {
    List<Product> findAllByActiveOrderByNameAsc(Boolean active);

    List<Product> findAllByIdInAndActiveTrue(Collection<Long> ids);

    List<Product> findAllByActiveTrue();

    boolean existsByBarcode(String barcode);

    @Query("""
    SELECT p
    FROM Product p
    WHERE p.active = true
      AND (LOWER(p.name) LIKE LOWER(CONCAT('%', :query, '%'))
           OR p.barcode = :query)
""")
    List<Product> search(@Param("query") String query);
}