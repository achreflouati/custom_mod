// Cost Center Tree Sort - NO frappe.ready calls
(function() {
    'use strict';
    console.log('Loading cost_center_tree_override.js - safe version');
    
    function getRoute() {
        try { 
            return window.frappe && frappe.get_route ? frappe.get_route() : []; 
        } catch (e) { 
            return []; 
        }
    }

    function addControls() {
        if (document.getElementById('cost-center-tree-sort-controls')) return;

        // try several locations for toolbar
        var toolbar = document.querySelector('.page-head .page-actions') || 
                     document.querySelector('.page-head .title-area') || 
                     document.querySelector('.page-actions');
        if (!toolbar) return;

        var wrapper = document.createElement('div');
        wrapper.id = 'cost-center-tree-sort-controls';
        wrapper.style.marginLeft = '10px';
        wrapper.style.display = 'inline-flex';
        wrapper.style.alignItems = 'center';

        var fieldSel = document.createElement('select');
        fieldSel.id = 'cost-center-tree-field';
        fieldSel.style.marginRight = '6px';
        var opt1 = document.createElement('option'); 
        opt1.value = 'name'; 
        opt1.text = 'Name';
        var opt2 = document.createElement('option'); 
        opt2.value = 'number'; 
        opt2.text = 'Number';
        fieldSel.appendChild(opt1); 
        fieldSel.appendChild(opt2);

        var btn = document.createElement('button');
        btn.id = 'cost-center-tree-order';
        btn.className = 'btn btn-default btn-xs';
        btn.innerText = 'Asc';

        wrapper.appendChild(fieldSel);
        wrapper.appendChild(btn);
        toolbar.appendChild(wrapper);

        btn.addEventListener('click', function() {
            btn.innerText = (btn.innerText === 'Asc') ? 'Desc' : 'Asc';
            sortAllTrees(fieldSel.value, btn.innerText.toLowerCase());
        });

        fieldSel.addEventListener('change', function() {
            sortAllTrees(fieldSel.value, btn.innerText.toLowerCase());
        });
        
        console.log('Cost Center tree controls added successfully');
    }

    function normalizeValue(v) {
        if (v === undefined || v === null) return '';
        return String(v).trim().toLowerCase();
    }

    function compareValues(a, b, order) {
        // try numeric compare
        var na = parseFloat(a.replace(/[^0-9.-]+/g, ''));
        var nb = parseFloat(b.replace(/[^0-9.-]+/g, ''));
        if (!isNaN(na) && !isNaN(nb)) {
            return order === 'asc' ? na - nb : nb - na;
        }
        if (a < b) return order === 'asc' ? -1 : 1;
        if (a > b) return order === 'asc' ? 1 : -1;
        return 0;
    }

    function sortParentUl(ul, field, order) {
        var items = Array.from(ul.querySelectorAll(':scope > li[data-name]'));
        if (items.length <= 1) return;

        items.sort(function(li1, li2) {
            var val1 = '';
            var val2 = '';
            if (field === 'number') {
                val1 = li1.getAttribute('data-number') || li1.getAttribute('data-name') || li1.textContent;
                val2 = li2.getAttribute('data-number') || li2.getAttribute('data-name') || li2.textContent;
            } else {
                val1 = li1.getAttribute('data-name') || li1.textContent;
                val2 = li2.getAttribute('data-name') || li2.textContent;
            }
            val1 = normalizeValue(val1);
            val2 = normalizeValue(val2);
            return compareValues(val1, val2, order);
        });

        // append in order
        items.forEach(function(it) { ul.appendChild(it); });
    }

    function sortAllTrees(field, order) {
        var trees = document.querySelectorAll('.tree');
        if (!trees || trees.length === 0) return;
        trees.forEach(function(tree) {
            Array.from(tree.querySelectorAll('ul')).forEach(function(ul) {
                sortParentUl(ul, field, order);
            });
        });
        console.log('Sorted trees by', field, order);
    }

    function observeAndSort() {
        var body = document.body;
        if (!body) return;
        var observer = new MutationObserver(function(mutations) {
            mutations.forEach(function(m) {
                if (m.addedNodes && m.addedNodes.length) {
                    if (document.querySelector('.tree')) {
                        setTimeout(function() {
                            addControls();
                            var sel = document.getElementById('cost-center-tree-field');
                            var btn = document.getElementById('cost-center-tree-order');
                            if (sel && btn) {
                                sortAllTrees(sel.value, btn.innerText.toLowerCase());
                            } else {
                                sortAllTrees('name', 'asc');
                            }
                        }, 200);
                    }
                }
            });
        });
        observer.observe(body, { childList: true, subtree: true });
    }

    // Main initialization - NO frappe.ready
    function init() {
        console.log('Initializing cost_center_tree_override - safe mode');

        var route = getRoute();
        if (route && route[0] === 'Tree' && route[1] === 'Cost Center') {
            setTimeout(function() {
                addControls();
                sortAllTrees('name', 'asc');
            }, 500);
        }

        if (window.frappe && frappe.router && typeof frappe.router.on === 'function') {
            try {
                frappe.router.on('change', function() {
                    setTimeout(function() {
                        var r = getRoute();
                        if (r && r[0] === 'Tree' && r[1] === 'Cost Center') {
                            addControls();
                            sortAllTrees('name', 'asc');
                        }
                    }, 500);
                });
            } catch (e) {
                console.log('Router setup failed:', e);
            }
        }

        observeAndSort();
    }

    // Safe init
    if (document.readyState === 'complete') {
        init();
    } else if (document.readyState === 'interactive') {
        setTimeout(init, 100);
    } else {
        document.addEventListener('DOMContentLoaded', init);
    }
})();
// Simple treeview settings - safe version
(function() {
    'use strict';
    
    function setupTreeviewSettings() {
        console.log('Setting up treeview settings safely');
        
        if (!window.frappe || !frappe.treeview_settings || !frappe.treeview_settings["Cost Center"]) {
            console.log('Cost Center treeview settings not available');
            return;
        }

        var settings = frappe.treeview_settings["Cost Center"];
        settings.filters = settings.filters || [];

        var hasSort = settings.filters.some(function(f) { 
            return f.fieldname === "sort_field"; 
        });
        
        if (!hasSort) {
            settings.filters.push({
                fieldname: "sort_field",
                fieldtype: "Select", 
                options: [
                    { label: "Name", value: "name" },
                    { label: "Number", value: "cost_center_number" }
                ],
                label: "Sort By",
                default: "name"
            });
            
            settings.filters.push({
                fieldname: "sort_order",
                fieldtype: "Select",
                options: [
                    { label: "Ascending", value: "asc" },
                    { label: "Descending", value: "desc" }
                ],
                label: "Sort Order", 
                default: "asc"
            });
            
            console.log('Added sort filters to Cost Center tree');
        }
    }

    // Try setup periodically
    var attempt = 0;
    var maxAttempts = 20;
    
    function trySetup() {
        attempt++;
        if (window.frappe && frappe.treeview_settings) {
            setupTreeviewSettings();
        } else if (attempt < maxAttempts) {
            setTimeout(trySetup, 250);
        }
    }
    
    if (document.readyState === 'complete') {
        trySetup();
    } else {
        document.addEventListener('DOMContentLoaded', trySetup);
    }
})();
