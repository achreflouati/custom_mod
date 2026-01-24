
import frappe
from erpnext.stock.doctype.delivery_note.delivery_note import DeliveryNote as ERPNextDeliveryNote
from erpnext.controllers.stock_controller import get_warehouse_account_map
from frappe.utils import flt
from frappe import _

class CustomDeliveryNote(ERPNextDeliveryNote):
    def get_gl_entries(self, warehouse_account=None):
        if not warehouse_account:
            warehouse_account = get_warehouse_account_map(self.company)

        sle_map = self.get_stock_ledger_details()
        voucher_details = self.get_voucher_details(None, None, sle_map)

        gl_list = []
        warehouse_with_no_account = []
        precision = self.get_debit_field_precision()

        for item_row in voucher_details:
            sle_list = sle_map.get(item_row.name)
            if not sle_list:
                continue

            for sle in sle_list:
                if not warehouse_account.get(sle.warehouse):
                    if sle.warehouse not in warehouse_with_no_account:
                        warehouse_with_no_account.append(sle.warehouse)
                    continue

                self.check_expense_account(item_row)

                # Deferred Expense logic (sans schedule)
                enable_deferred = flt(getattr(item_row, "enable_deferred_expense", 0))
                deferred_account = getattr(item_row, "deferred_expense_account", None)

                if enable_deferred and deferred_account:
                    expense_account = deferred_account
                else:
                    expense_account = (
                        warehouse_account[item_row.target_warehouse]["account"]
                        if item_row.get("target_warehouse")
                        else item_row.expense_account
                    )

                stock_value = flt(sle.stock_value_difference, precision)

                # 1️⃣ Stock Account (Credit)
                gl_list.append(
                    self.get_gl_dict(
                        {
                            "account": warehouse_account[sle.warehouse]["account"],
                            "against": expense_account,
                            "cost_center": item_row.cost_center,
                            "project": sle.get("project") or item_row.project or self.project,
                            "remarks": self.remarks or _(u"Accounting Entry for Stock"),
                            "credit": abs(stock_value),
                            "is_opening": item_row.get("is_opening") or self.get("is_opening") or "No",
                        },
                        warehouse_account[sle.warehouse]["account_currency"],
                        item=item_row,
                    )
                )

                # 2️⃣ Deferred Expense OR COGS (Debit)
                gl_list.append(
                    self.get_gl_dict(
                        {
                            "account": expense_account,
                            "against": warehouse_account[sle.warehouse]["account"],
                            "cost_center": item_row.cost_center,
                            "remarks": getattr(self, "remarks", None) or _("Accounting Entry for Stock"),
                            "debit": abs(stock_value),
                            "project": sle.get("project") or item_row.project or self.project,
                            "is_opening": item_row.get("is_opening") or self.get("is_opening") or "No",
                        },
                        item=item_row,
                    )
                )

        return gl_list