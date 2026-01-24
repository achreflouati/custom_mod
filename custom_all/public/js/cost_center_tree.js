// Cost Center Tree - Extension pour ajout de filtres de tri
frappe.provide("frappe.treeview_settings");

// Attendre que les paramètres originaux soient chargés et les étendre
(function() {
    'use strict';
    
    function extendCostCenterTreeview() {
        if (!frappe.treeview_settings || !frappe.treeview_settings["Cost Center"]) {
            // Réessayer après 100ms si pas encore chargé
            setTimeout(extendCostCenterTreeview, 100);
            return;
        }
        
        var settings = frappe.treeview_settings["Cost Center"];
        
        // Vérifier si déjà étendu
        if (settings._extended_with_sort) {
            return;
        }
        
        console.log('Extending Cost Center treeview with sort filters');
        
        // Ajouter nos filtres de tri à la liste existante
        settings.filters = settings.filters || [];
        settings.filters.push(
            {
                fieldname: "sort_by",
                fieldtype: "Select", 
                options: "name\ncost_center_number\ncreation\nmodified",
                label: __("Trier par"),
                default: "name"
            },
            {
                fieldname: "sort_order",
                fieldtype: "Select",
                options: "asc\ndesc", 
                label: __("Ordre"),
                default: "asc"
            }
        );
        
        // Sauvegarder l'onload original
        settings._original_onload = settings.onload;
        
        // Étendre la fonction onload
        settings.onload = function(treeview) {
            // Appeler l'onload original d'abord
            if (settings._original_onload) {
                settings._original_onload.call(this, treeview);
            }
            
            // Stocker la référence
            window.cost_center_treeview = treeview;
            
            // Ajouter nos gestionnaires de changement
            setTimeout(function() {
                bindSortEvents(treeview);
            }, 500);
            
            console.log('Cost Center treeview loaded with sort extensions');
        };
        
        settings._extended_with_sort = true;
    }
    
    // Démarrer l'extension
    extendCostCenterTreeview();
})();

function bindSortEvents(treeview) {
    // Vérifier que les champs de tri existent
    if (!treeview.page.fields_dict.sort_by || !treeview.page.fields_dict.sort_order) {
        console.log('Sort fields not found, retrying...');
        setTimeout(function() { bindSortEvents(treeview); }, 500);
        return;
    }
    
    console.log('Binding sort events to Cost Center tree filters');
    
    // Gestionnaire pour le champ "Trier par"
    treeview.page.fields_dict.sort_by.df.change = function() {
        setTimeout(applySortToTree, 300);
    };
    
    // Gestionnaire pour le champ "Ordre"  
    treeview.page.fields_dict.sort_order.df.change = function() {
        setTimeout(applySortToTree, 300);
    };
    
    // Observer les changements dans l'arbre pour reappliquer le tri
    setupTreeObserver();
    
    // Appliquer le tri initial
    setTimeout(function() {
        applySortToTree();
    }, 100);
}

function setupTreeObserver() {
    if (!window.MutationObserver) return;
    
    var treeContainer = document.querySelector('.tree');
    if (!treeContainer) {
        setTimeout(setupTreeObserver, 500);
        return;
    }
    
    var observer = new MutationObserver(function(mutations) {
        var shouldSort = false;
        mutations.forEach(function(mutation) {
            if (mutation.addedNodes.length > 0) {
                for (var i = 0; i < mutation.addedNodes.length; i++) {
                    var node = mutation.addedNodes[i];
                    if (node.nodeType === 1 && (
                        node.classList.contains('tree-node') ||
                        node.querySelector && node.querySelector('.tree-link')
                    )) {
                        shouldSort = true;
                        break;
                    }
                }
            }
        });
        
        if (shouldSort) {
            console.log('Tree changed, reapplying sort');
            setTimeout(applySortToTree, 100);
        }
    });
    
    observer.observe(treeContainer, {
        childList: true,
        subtree: true
    });
    
    console.log('Tree observer setup for auto-sorting');
}

function applySortToTree() {
    if (!window.cost_center_treeview) {
        console.log('Treeview not available for sorting');
        return;
    }
    
    var treeview = window.cost_center_treeview;
    var sortBy = treeview.page.fields_dict.sort_by ? treeview.page.fields_dict.sort_by.get_value() : 'name';
    var sortOrder = treeview.page.fields_dict.sort_order ? treeview.page.fields_dict.sort_order.get_value() : 'asc';
    
    console.log('Applying sort:', sortBy, sortOrder);
    
    // Attendre un peu pour que l'arbre soit stable
    setTimeout(function() {
        // Trouver tous les conteneurs ul dans l'arbre
        var treeLevels = document.querySelectorAll('.tree ul');
        console.log('Found tree levels:', treeLevels.length);
        
        treeLevels.forEach(function(ul, index) {
            var items = Array.from(ul.querySelectorAll(':scope > li'));
            console.log('Level', index, 'has', items.length, 'items');
            
            if (items.length <= 1) return;
            
            // Trier les éléments
            items.sort(function(a, b) {
                var textA = getNodeSortValue(a, sortBy);
                var textB = getNodeSortValue(b, sortBy);
                
                console.log('Comparing:', textA, 'vs', textB);
                
                var comparison = 0;
                
                if (sortBy === 'cost_center_number') {
                    // Comparaison numérique
                    var numA = parseFloat(textA.replace(/[^0-9.-]/g, ''));
                    var numB = parseFloat(textB.replace(/[^0-9.-]/g, ''));
                    
                    if (!isNaN(numA) && !isNaN(numB)) {
                        comparison = numA - numB;
                    } else {
                        comparison = textA.localeCompare(textB, 'fr', { numeric: true });
                    }
                } else if (sortBy === 'creation' || sortBy === 'modified') {
                    // Comparaison de dates
                    var dateA = new Date(textA);
                    var dateB = new Date(textB);
                    comparison = dateA.getTime() - dateB.getTime();
                } else {
                    // Comparaison alphabétique
                    comparison = textA.localeCompare(textB, 'fr', { 
                        numeric: true, 
                        sensitivity: 'base' 
                    });
                }
                
                return sortOrder === 'desc' ? -comparison : comparison;
            });
            
            console.log('Sorted order:', items.map(function(item) { 
                return getNodeSortValue(item, sortBy); 
            }));
            
            // Réorganiser dans le DOM avec force
            items.forEach(function(item) {
                ul.removeChild(item);
            });
            
            items.forEach(function(item) {
                ul.appendChild(item);
            });
        });
        
        console.log('Tree sorted by', sortBy, sortOrder);
    }, 100);
}

function getNodeSortValue(li, field) {
    // Essayer d'obtenir la valeur depuis les attributs data
    var value = '';
    
    if (field === 'cost_center_number') {
        value = li.getAttribute('data-value') || 
               li.querySelector('[data-value]')?.getAttribute('data-value') ||
               '';
        
        // Si pas trouvé, essayer d'extraire du texte
        if (!value) {
            var linkText = li.querySelector('a.tree-link')?.textContent || '';
            // Rechercher un motif de numéro au début
            var match = linkText.match(/^(\d+)/);
            value = match ? match[1] : linkText;
        }
    } else if (field === 'creation') {
        value = li.getAttribute('data-creation') || new Date().toISOString();
    } else if (field === 'modified') {
        value = li.getAttribute('data-modified') || new Date().toISOString();
    } else {
        // Pour 'name' ou autres champs
        var linkEl = li.querySelector('a.tree-link') || 
                    li.querySelector('.tree-label') ||
                    li.querySelector('a');
        
        value = linkEl?.textContent ||
               li.getAttribute('data-name') ||
               li.getAttribute('title') ||
               li.textContent;
    }
    
    return value.trim();
}

// Fonction globale pour tri manuel
window.sortCostCenterTreeManual = function(field, order) {
    if (window.cost_center_treeview) {
        var treeview = window.cost_center_treeview;
        if (treeview.page.fields_dict.sort_by) {
            treeview.page.fields_dict.sort_by.set_value(field || 'name');
        }
        if (treeview.page.fields_dict.sort_order) {
            treeview.page.fields_dict.sort_order.set_value(order || 'asc');
        }
        setTimeout(function() {
            applySortToTree();
        }, 100);
    }
};

console.log('Cost Center tree sorting module loaded');