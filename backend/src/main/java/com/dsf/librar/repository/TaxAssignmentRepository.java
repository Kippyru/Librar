package com.dsf.librar.repository;

import com.dsf.librar.entity.TaxAssignment;
import com.dsf.librar.entity.records.TaxRuleView;
import com.dsf.librar.enums.TaxAssignmentScope;
import com.dsf.librar.enums.TaxOperation;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.Collection;
import java.util.List;

public interface TaxAssignmentRepository extends JpaRepository<TaxAssignment, Long> {

    List<TaxAssignment> findByTaxId(Long taxId);

    List<TaxAssignment> findByProductId(Long productId);

    List<TaxAssignment> findByCategoryId(Long categoryId);

    @Query("""
    SELECT new com.dsf.librar.entity.records.TaxRuleView(
        t.id, a.scope, p.id, c.id, a.effect, a.priority)
    FROM TaxAssignment a
    JOIN a.tax t
    LEFT JOIN a.product p
    LEFT JOIN a.category c
    WHERE a.active = true
      AND t.active = true
      AND a.operation IN :operations
      AND a.validFrom <= :date
      AND (a.validUntil IS NULL OR a.validUntil >= :date)
""")
    List<TaxRuleView> findActiveRules(
            @Param("operations") Collection<TaxOperation> operations,
            @Param("date") LocalDate date
    );
}