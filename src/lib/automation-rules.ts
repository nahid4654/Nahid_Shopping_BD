export interface AutomationRuleEvaluation {
  tags: string[];
  telegramSpecialAlert: boolean;
  lowStockAlert: boolean;
  loyalBuyerBadge: boolean;
}

export const DEFAULT_AUTOMATION_THRESHOLDS = {
  vipOrderMinBdt: 5000,
  lowStockMaxUnits: 5,
  loyalBuyerMinOrders: 3,
};

export function evaluateOrderAutomation(params: {
  orderTotalBdt: number;
  customerPriorOrderCount: number;
}): AutomationRuleEvaluation {
  const tags: string[] = [];
  const isVip = params.orderTotalBdt >= DEFAULT_AUTOMATION_THRESHOLDS.vipOrderMinBdt;
  const isLoyal = params.customerPriorOrderCount + 1 >= DEFAULT_AUTOMATION_THRESHOLDS.loyalBuyerMinOrders;

  if (isVip) tags.push('VIP');
  if (isLoyal) tags.push('Loyal Buyer');

  return {
    tags,
    telegramSpecialAlert: isVip,
    lowStockAlert: false,
    loyalBuyerBadge: isLoyal,
  };
}

export function shouldTriggerLowStockAlert(stockQty: number): boolean {
  return stockQty <= DEFAULT_AUTOMATION_THRESHOLDS.lowStockMaxUnits;
}
