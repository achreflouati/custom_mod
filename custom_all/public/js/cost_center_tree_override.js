// custom_all: override / extend Cost Center TreeView settings
// - replace get_tree_nodes with custom wrapper
// - add Sort By / Sort Order filters
// - add quick action buttons: Sort Alpha, Sort Numeric, Groups First

frappe.ready(function () {
	if (!frappe.treeview_settings || !frappe.treeview_settings["Cost Center"]) {
		return;
	}

	var settings = frappe.treeview_settings["Cost Center"];

	// Redirect node provider to our wrapper so backend logic stays in this app
	settings.get_tree_nodes = "custom_all.api.get_children";

	// Ensure filters array exists
	settings.filters = settings.filters || [];

	// Add sort_field and sort_order filters if not present
	var has_sort_field = settings.filters.some(function (f) {
		return f.fieldname === "sort_field";
	});

	if (!has_sort_field) {
		settings.filters.push({
			fieldname: "sort_field",
			fieldtype: "Select",
			options: [
				{ label: __("Name"), value: "name" },
				{ label: __("Cost Center Number"), value: "cost_center_number" },
				{ label: __("Creation Date"), value: "creation" },
				{ label: __("Modified Date"), value: "modified" },
				{ label: __("Groups First"), value: "is_group" }
			],
			label: __("Sort By"),
			default: "name",
		});
	}

	var has_sort_order = settings.filters.some(function (f) {
		return f.fieldname === "sort_order";
	});

	if (!has_sort_order) {
		settings.filters.push({
			fieldname: "sort_order",
			fieldtype: "Select",
			options: [
				{ label: __("Ascending"), value: "asc" },
				{ label: __("Descending"), value: "desc" }
			],
			label: __("Sort Order"),
			default: "asc",
		});
	}

	// Keep existing onload but extend it
	var original_onload = settings.onload;
	settings.onload = function (treeview) {
		if (original_onload) {
			original_onload(treeview);
		}

		// Add quick button: Sort Alpha
		treeview.page.add_inner_button(__("Sort Alpha"), function () {
			if (treeview.page && treeview.page.fields_dict) {
				if (treeview.page.fields_dict.sort_field) treeview.page.fields_dict.sort_field.set_value("name");
				if (treeview.page.fields_dict.sort_order) treeview.page.fields_dict.sort_order.set_value("asc");
			}
			treeview.rebuild_tree();
		}, __("View"));

		// Quick button: Sort Numeric (by cost_center_number)
		treeview.page.add_inner_button(__("Sort Numeric"), function () {
			if (treeview.page && treeview.page.fields_dict) {
				if (treeview.page.fields_dict.sort_field) treeview.page.fields_dict.sort_field.set_value("cost_center_number");
				if (treeview.page.fields_dict.sort_order) treeview.page.fields_dict.sort_order.set_value("asc");
			}
			treeview.rebuild_tree();
		}, __("View"));

		// Quick button: Groups First
		treeview.page.add_inner_button(__("Groups First"), function () {
			if (treeview.page && treeview.page.fields_dict) {
				if (treeview.page.fields_dict.sort_field) treeview.page.fields_dict.sort_field.set_value("is_group");
				if (treeview.page.fields_dict.sort_order) treeview.page.fields_dict.sort_order.set_value("asc");
			}
			treeview.rebuild_tree();
		}, __("View"));
	};

	// write back
	frappe.treeview_settings["Cost Center"] = settings;
});
