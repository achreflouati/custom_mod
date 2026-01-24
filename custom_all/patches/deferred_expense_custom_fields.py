# Fichier de création des Custom Fields pour Deferred Expense sur Delivery Note Item
import frappe

def create_deferred_expense_custom_fields():
    from frappe.custom.doctype.custom_field.custom_field import create_custom_field
    fields = [
        {
            "dt": "Delivery Note Item",
            "fieldname": "enable_deferred_expense",
            "label": "Enable Deferred Expense",
            "fieldtype": "Check",
            "insert_after": "expense_account",
            "default": 0,
        },
        {
            "dt": "Delivery Note Item",
            "fieldname": "deferred_expense_account",
            "label": "Deferred Expense Account",
            "fieldtype": "Link",
            "options": "Account",
            "insert_after": "enable_deferred_expense",
        },
        {
            "dt": "Delivery Note Item",
            "fieldname": "service_start_date",
            "label": "Service Start Date",
            "fieldtype": "Date",
            "insert_after": "deferred_expense_account",
        },
        {
            "dt": "Delivery Note Item",
            "fieldname": "service_end_date",
            "label": "Service End Date",
            "fieldtype": "Date",
            "insert_after": "service_start_date",
        },
    ]
    for field in fields:
        create_custom_field(field["dt"], field)

# Pour exécution manuelle :
# create_deferred_expense_custom_fields()
