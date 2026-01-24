frappe.ui.form.on('Delivery Note Item', {
    item_code: function(frm, cdt, cdn) {
        set_deferred_expense_account(frm, cdt, cdn);
    },
    enable_deferred_expense: function(frm, cdt, cdn) {
        set_deferred_expense_account(frm, cdt, cdn);
    }
});

function set_deferred_expense_account(frm, cdt, cdn) {
    var row = locals[cdt][cdn];
    if (!row.item_code || !row.enable_deferred_expense) {
        frappe.model.set_value(cdt, cdn, 'deferred_expense_account', '');
        return;
    }
    frappe.call({
        method: 'frappe.client.get',
        args: {
            doctype: 'Item',
            name: row.item_code
        },
        callback: function(r) {
            if (r.message) {
                var item = r.message;
                // 1. Prendre le Deferred Expense Account par défaut de l'item
                var deferred_account = item.deferred_expense_account;
                // 2. Sinon, prendre le Default Expense Account
                if (!deferred_account && item.expense_account) {
                    deferred_account = item.expense_account;
                }
                frappe.model.set_value(cdt, cdn, 'deferred_expense_account', deferred_account || '');
            }
        }
    });
}
