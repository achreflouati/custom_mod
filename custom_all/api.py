import frappe
from frappe import _


def _sort_tree_data(data, sort_field="name", sort_order="asc"):
	"""Sort tree data manually as fallback when underlying tree method doesn't support sorting."""
	if not data or not isinstance(data, list):
		return data

	reverse = sort_order.lower() == "desc"

	try:
		if sort_field == "title":
			data.sort(key=lambda x: (x.get("title") or x.get("value") or "").lower(), reverse=reverse)
		elif sort_field == "value" or sort_field == "name":
			data.sort(key=lambda x: (x.get("value") or "").lower(), reverse=reverse)
		elif sort_field == "expandable" or sort_field == "is_group":
			# Sort groups first, then by name
			data.sort(key=lambda x: (not x.get("expandable", False), (x.get("title") or x.get("value") or "").lower()), reverse=reverse)
		else:
			# Default sorting by value
			data.sort(key=lambda x: (x.get("value") or "").lower(), reverse=reverse)
	except (TypeError, AttributeError):
		pass

	return data


@frappe.whitelist()
def get_all_nodes(doctype, label, parent, tree_method, sort_field="name", sort_order="asc", **filters):
	"""Recursively gets all data from tree nodes with sorting options"""

	filters.pop("cmd", None)
	filters.pop("data", None)
	filters.pop("sort_field", None)
	filters.pop("sort_order", None)

	tree_method = frappe.get_attr(tree_method)

	if tree_method not in frappe.whitelisted:
		frappe.throw(_("Not Permitted"), frappe.PermissionError)

	# Pass sorting parameters to tree_method if supported
	try:
		data = tree_method(doctype, parent, sort_field=sort_field, sort_order=sort_order, **filters)
	except TypeError:
		# Fallback if tree_method doesn't support sorting parameters
		data = tree_method(doctype, parent, **filters)
		data = _sort_tree_data(data, sort_field, sort_order)

	out = [dict(parent=label, data=data)]

	filters.pop("is_root", None)
	to_check = [d.get("value") for d in data if d.get("expandable")]

	while to_check:
		parent = to_check.pop()
		try:
			data = tree_method(doctype, parent, is_root=False, sort_field=sort_field, sort_order=sort_order, **filters)
		except TypeError:
			data = tree_method(doctype, parent, is_root=False, **filters)
			data = _sort_tree_data(data, sort_field, sort_order)

		out.append(dict(parent=parent, data=data))
		for d in data:
			if d.get("expandable"):
				to_check.append(d.get("value"))

	return out


@frappe.whitelist()
def get_children(doctype, parent="", company=None, is_root=False, sort_field="name", sort_order="asc", **filters):
	"""Get children with optional sorting. Mirrors extended behavior applied in TreeView history."""
	# Normalize booleans
	if isinstance(is_root, str):
		is_root = frappe.utils.cint(is_root)

	parent_field = "parent_" + frappe.scrub(doctype)
	fields = ["name as value", "is_group as expandable"]
	qfilters = [["docstatus", "<", 2]]

	qfilters.append([f'ifnull(`{parent_field}`,"")', "=", "" if is_root else parent])

	if is_root:
		if doctype == "Account":
			fields += ["root_type", "report_type", "account_currency"]
		if company:
			qfilters.append(["company", "=", company])
	else:
		if doctype == "Account":
			fields += ["root_type", "account_currency"]
		fields += [parent_field + " as parent"]

	# Validate sort_order
	if sort_order.lower() not in ["asc", "desc"]:
		sort_order = "asc"

	# Determine order_by
	order_by = None
	meta = frappe.get_meta(doctype)
	if sort_field == "title":
		title_field = meta.get("title_field") or "name"
		order_by = f"{title_field} {sort_order}"
	elif sort_field == "name" or sort_field == "value":
		order_by = f"name {sort_order}"
	elif sort_field in ["is_group", "expandable"]:
		order_by = f"is_group desc, name {sort_order}"
	elif sort_field in ["creation", "modified"] and meta.has_field(sort_field):
		order_by = f"{sort_field} {sort_order}"
	else:
		if meta.has_field(sort_field):
			order_by = f"{sort_field} {sort_order}"
		else:
			order_by = f"name {sort_order}"

	acc = frappe.get_list(doctype, fields=fields, filters=qfilters, order_by=order_by)

	# For Account, keep existing specialized sort logic if present in erpnext
	if doctype == "Account":
		try:
			sort_accounts = frappe.get_attr("erpnext.accounts.report.financial_statements.sort_accounts")
			if sort_field == "name":
				sort_accounts(acc, is_root, key="value")
		except Exception:
			pass

	return acc
