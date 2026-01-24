# -*- coding: utf-8 -*-
"""
Override for frappe.desk.treeview.get_children specifically for Cost Center doctype
Adds extra fields (cost_center_number, creation, modified) for enhanced sorting
Compatible with Frappe v14, v15, v16
"""

import frappe
from frappe.desk.treeview import get_children as original_get_children


def get_children_with_cost_center_fields(doctype=None, parent=None, is_root=None, **kwargs):
    """
    Custom override for get_children that only affects Cost Center doctype.
    For all other doctypes, calls the original function unchanged.
    
    For Cost Center, adds additional fields needed for enhanced sorting:
    - cost_center_number: For numeric sorting
    - creation: For creation date sorting  
    - modified: For modification date sorting
    """
    
    # Only apply custom logic for Cost Center doctype
    if doctype != "Cost Center":
        return original_get_children(doctype=doctype, parent=parent, is_root=is_root, **kwargs)
    
    # Custom logic for Cost Center
    try:
        # Get company filter from kwargs or use default
        company = kwargs.get('company')
        
        # Build base filters
        filters = [['docstatus', '<', 2]]
        
        # Handle parent filtering
        parent_field = f"parent_{frappe.scrub(doctype)}"
        if is_root:
            filters.append([parent_field, 'is', 'not set'])
            if company:
                filters.append(['company', '=', company])
        else:
            filters.append([parent_field, '=', parent or ''])
        
        # Define fields to fetch - including extra fields for sorting
        fields = [
            'name as value',
            'name as title', 
            'is_group as expandable',
            'cost_center_number',
            'creation',
            'modified'
        ]
        
        # Add parent field if not root
        if not is_root:
            fields.append(f'{parent_field} as parent')
            
        # Add root-specific fields for Cost Center
        if is_root and doctype == "Cost Center":
            fields.extend(['company'])
        
        # Fetch data with default sorting by name
        data = frappe.get_list(
            doctype,
            fields=fields,
            filters=filters,
            order_by='name',  # Default sort, JS will handle custom sorting
            limit_page_length=None
        )
        
        # Post-process data to ensure compatibility
        for item in data:
            # Ensure title field exists (fallback to value)
            if not item.get('title'):
                item['title'] = item.get('value', '')
                
            # Ensure expandable is boolean
            item['expandable'] = bool(item.get('expandable', 0))
            
            # Format dates consistently
            if item.get('creation'):
                item['creation'] = str(item['creation'])
            if item.get('modified'):
                item['modified'] = str(item['modified'])
                
            # Ensure cost_center_number is string
            if item.get('cost_center_number'):
                item['cost_center_number'] = str(item['cost_center_number'])
        
        return data
        
    except Exception as e:
        # Fallback to original function if any error occurs
        frappe.log_error(f"Cost Center treeview override error: {str(e)}")
        return original_get_children(doctype=doctype, parent=parent, is_root=is_root, **kwargs)