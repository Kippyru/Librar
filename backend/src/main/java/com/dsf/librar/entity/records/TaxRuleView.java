package com.dsf.librar.entity.records;

import com.dsf.librar.enums.TaxAssignmentEffect;
import com.dsf.librar.enums.TaxAssignmentScope;

//proyección liviana de TaxAssignment: solo los ids, sin cargar productos ni categorías
public record TaxRuleView(
        Long taxId,
        TaxAssignmentScope scope,
        Long productId,
        Long categoryId,
        TaxAssignmentEffect effect,
        Integer priority
) {
}
