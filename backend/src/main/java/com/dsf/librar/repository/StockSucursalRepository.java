package com.dsf.librar.repository;

import com.dsf.librar.entity.StockSucursal;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

@Repository
public interface StockSucursalRepository extends JpaRepository<StockSucursal, Long> {

    Optional<StockSucursal> findByProductIdAndSucursalId(
            Long product,
            Long sucursal
    );
    @Query("""
                SELECT s
                FROM StockSucursal s
                WHERE s.amount <= s.product.minimumStock
            """)
    List<StockSucursal> findLowStock();

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
    SELECT s
    FROM StockSucursal s
    WHERE s.product.id = :productId
      AND s.sucursal.id = :sucursalId
""")
    Optional<StockSucursal> findForUpdate(
            @Param("productId") Long productId,
            @Param("sucursalId") Long sucursalId
    );

    List<StockSucursal> findAllBySucursal_IdAndProduct_IdIn(
            Long sucursalId,
            Collection<Long> productIds
    );

}