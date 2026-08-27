let productos = [];
 
let carrito = [];
let couponApplied = false;
let discountMultiplier = 1.0;
let activeCategory = "todos";
let searchWord = "";
let activeSort = "defecto";
 
const API_BASE_URL = "http://localhost:8080/orders";
const API_PRODUCTS_URL = "http://localhost:8080/products";
 
document.addEventListener("DOMContentLoaded", () => {
    loadTheme();
    loadCart();
    fetchProductos();
    setupFormValidation();
});

function loadTheme() {
    const savedTheme = localStorage.getItem("ts_theme");
    const sunIcon = document.getElementById("sunIcon");
    const moonIcon = document.getElementById("moonIcon");
    
    if (savedTheme === "light") {
        document.documentElement.classList.add("light-theme");
        if (sunIcon) sunIcon.classList.remove("hidden");
        if (moonIcon) moonIcon.classList.add("hidden");
    } else {
        document.documentElement.classList.remove("light-theme");
        if (sunIcon) sunIcon.classList.add("hidden");
        if (moonIcon) moonIcon.classList.remove("hidden");
    }
}

function toggleTheme() {
    const isLight = document.documentElement.classList.toggle("light-theme");
    localStorage.setItem("ts_theme", isLight ? "light" : "dark");
    
    const sunIcon = document.getElementById("sunIcon");
    const moonIcon = document.getElementById("moonIcon");
    
    if (isLight) {
        if (sunIcon) sunIcon.classList.remove("hidden");
        if (moonIcon) moonIcon.classList.add("hidden");
    } else {
        if (sunIcon) sunIcon.classList.add("hidden");
        if (moonIcon) moonIcon.classList.remove("hidden");
    }
}

const PRODUCT_METADATA = {
    "laptop": {
        imagen: "imagenes/laptop.jpg",
        categoria: "hardware",
        descripcion: "Intel Core i7, 16GB RAM, SSD 512GB. Rendimiento excepcional para cualquier juego.",
        etiqueta: "Más Vendido"
    },
    "teclado": {
        imagen: "imagenes/teclado gamer.jpeg",
        categoria: "perifericos",
        descripcion: "Iluminación RGB totalmente configurable, switches mecánicos de alta durabilidad.",
        etiqueta: "Nuevo"
    },
    "mouse": {
        imagen: "imagenes/mousegamer.jpeg",
        categoria: "perifericos",
        descripcion: "Sensor óptico de alta precisión ideal para eSports y largas sesiones de trabajo.",
        etiqueta: "Oferta"
    },
    "monitor": {
        imagen: "imagenes/monitor.jpg",
        categoria: "hardware",
        descripcion: "Pantalla IPS Full HD con frecuencia de actualización optimizada para juego fluido.",
        etiqueta: "Recomendado"
    },
    "audifono": {
        imagen: "imagenes/audifono gamer.jpeg",
        categoria: "perifericos",
        descripcion: "Sonido envolvente 7.1 posicional, micrófono retráctil y almohadillas viscoelásticas.",
        etiqueta: "Popular"
    },
    "audífonos": {
        imagen: "imagenes/audifono gamer.jpeg",
        categoria: "perifericos",
        descripcion: "Sonido envolvente 7.1 posicional, micrófono retráctil y almohadillas viscoelásticas.",
        etiqueta: "Popular"
    }
};

async function fetchProductos() {
    try {
        const response = await fetch(API_PRODUCTS_URL);
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        const data = await response.json();
        
        productos = data.map(p => {
            const nameLower = p.name.toLowerCase();
            
            // Valores por defecto en caso de no encontrar coincidencia
            let metadata = {
                imagen: "imagenes/default.jpg",
                categoria: "hardware",
                descripcion: `Dispositivo premium ${p.name}. Stock disponible: ${p.stock} unidades.`,
                etiqueta: p.stock < 5 ? "Pocas Unidades" : "Nuevo"
            };

            // Buscar en el diccionario de metadatos estáticos
            for (const key in PRODUCT_METADATA) {
                if (nameLower.includes(key)) {
                    metadata = { ...metadata, ...PRODUCT_METADATA[key] };
                    break;
                }
            }

            return {
                id: p.id,
                nombre: p.name,
                precio: p.price,
                stock: p.stock,
                imagen: metadata.imagen,
                categoria: metadata.categoria,
                descripcion: metadata.descripcion,
                etiqueta: metadata.etiqueta,
                rating: 5,
                reviews: Math.floor(Math.random() * 100) + 15
            };
        });

        renderProducts();
    } catch (error) {
        console.error("Error al cargar los productos:", error);
        showToast("Error al cargar el catálogo de productos ❌", "error");
    }
}

function toggleMobileMenu() {
    const menu = document.getElementById("mobileMenu");
    const icon = document.getElementById("hamburgerIcon");
    if (menu.classList.contains("hidden")) {
        menu.classList.remove("hidden");
        icon.innerHTML = `<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/>`;
    } else {
        menu.classList.add("hidden");
        icon.innerHTML = `<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16"/>`;
    }
}

function setCategory(cat) {
    activeCategory = cat;
    document.querySelectorAll(".cat-tab").forEach(btn => {
        if (btn.dataset.cat === cat) {
            btn.className = "cat-tab px-5 py-2.5 bg-gradient-to-r from-indigo-500 to-purple-500 text-white font-bold rounded-xl shadow-lg shadow-indigo-500/15 transition-all text-sm";
        } else {
            btn.className = "cat-tab px-5 py-2.5 bg-brand-border/40 hover:bg-brand-border text-slate-300 hover:text-white border border-brand-border rounded-xl transition-all text-sm";
        }
    });
    renderProducts();
}

function handleSearch(event) {
    searchWord = event.target.value.toLowerCase().trim();
    renderProducts();
}

function handleSort(event) {
    activeSort = event.target.value;
    renderProducts();
}

function renderProducts() {
    const grid = document.getElementById("gridProductos");
    grid.innerHTML = "";
    
    let filtered = productos.filter(p => {
        const matchesCat = activeCategory === "todos" || p.categoria === activeCategory;
        const matchesSearch = p.nombre.toLowerCase().includes(searchWord) || p.descripcion.toLowerCase().includes(searchWord);
        return matchesCat && matchesSearch;
    });

    if (activeSort === "precio-asc") {
        filtered.sort((a, b) => a.precio - b.precio);
    } else if (activeSort === "precio-desc") {
        filtered.sort((a, b) => b.precio - a.precio);
    } else if (activeSort === "rating-desc") {
        filtered.sort((a, b) => b.rating - a.rating || b.reviews - a.reviews);
    }
    
    if (filtered.length === 0) {
        grid.innerHTML = `
            <div class="col-span-full text-center py-20 bg-brand-card/25 border border-brand-border/40 rounded-3xl">
                <svg class="w-16 h-16 mx-auto mb-4 text-slate-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/>
                </svg>
                <p class="text-slate-400 font-medium">No se encontraron productos coincidentes.</p>
            </div>
        `;
        return;
    }
    
    filtered.forEach(p => {
        let badgeColor = "bg-indigo-500";
        if (p.etiqueta === "Nuevo") badgeColor = "bg-emerald-500";
        if (p.etiqueta === "Oferta") badgeColor = "bg-pink-500";
        if (p.etiqueta === "Popular") badgeColor = "bg-purple-500";
        if (p.etiqueta === "Recomendado") badgeColor = "bg-cyan-500";

        let stars = "";
        for (let i = 0; i < 5; i++) {
            if (i < p.rating) {
                stars += `<svg class="w-4 h-4 text-amber-400 fill-current" viewBox="0 0 20 20"><path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z"/></svg>`;
            } else {
                stars += `<svg class="w-4 h-4 text-slate-600 fill-current" viewBox="0 0 20 20"><path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z"/></svg>`;
            }
        }

        grid.innerHTML += `
            <div class="glass-panel rounded-3xl overflow-hidden shadow-xl border border-brand-border/60 hover:border-indigo-500/50 hover:shadow-indigo-500/5 transition-all duration-300 group flex flex-col h-full">
                <div class="relative overflow-hidden aspect-video bg-brand-deep border-b border-brand-border/50">
                    <img src="${p.imagen}" alt="${p.nombre}" class="w-full h-full object-cover image-zoom-hover">
                    <span class="absolute top-4 left-4 px-3 py-1 ${badgeColor} text-white font-bold text-[10px] uppercase rounded-full tracking-wider shadow-lg">${p.etiqueta}</span>
                </div>
                <div class="p-6 flex flex-col flex-grow">
                    <div class="flex items-center gap-1.5 mb-2">
                        <div class="flex">${stars}</div>
                        <span class="text-xs text-slate-500 font-medium">(${p.reviews})</span>
                    </div>
                    <h3 class="text-xl font-bold text-white mb-2 group-hover:text-cyan-400 transition-colors">${p.nombre}</h3>
                    <p class="text-slate-400 text-sm leading-relaxed mb-6 flex-grow">${p.descripcion}</p>
                    <div class="flex items-center justify-between mt-auto">
                        <div>
                            <span class="text-xs text-slate-500 block uppercase font-semibold">Precio</span>
                            <span class="text-2xl font-black text-white">$${p.precio}</span>
                        </div>
                        <button onclick="agregar(${p.id})" class="py-3 px-5 bg-indigo-600 hover:bg-indigo-500 active:scale-95 text-white font-bold text-sm rounded-xl transition-all flex items-center gap-2 shadow-lg shadow-indigo-600/20 group-hover:bg-gradient-to-r group-hover:from-indigo-500 group-hover:to-purple-500">
                            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M12 6v6m0 0v6m0-6h6m-6 0H6"/></svg>
                            Comprar
                        </button>
                    </div>
                </div>
            </div>
        `;
    });
}

function loadCart() {
    try {
        const storedCart = localStorage.getItem("ts_carrito");
        if (storedCart) {
            carrito = JSON.parse(storedCart);
        }
        const storedCoupon = localStorage.getItem("ts_coupon");
        if (storedCoupon === "true") {
            couponApplied = true;
            discountMultiplier = 0.9;
            document.getElementById("couponInput").value = "WELCOME10";
        }
    } catch (e) {
        carrito = [];
    }
    mostrar();
}

function saveCart() {
    localStorage.setItem("ts_carrito", JSON.stringify(carrito));
    localStorage.setItem("ts_coupon", couponApplied.toString());
}

function agregar(id) {
    const product = productos.find(p => p.id === id);
    if (!product) return;

    const existingIndex = carrito.findIndex(item => item.id === id);
    if (existingIndex > -1) {
        carrito[existingIndex].qty += 1;
    } else {
        carrito.push({
            id: product.id,
            nombre: product.nombre,
            precio: product.precio,
            imagen: product.imagen,
            qty: 1
        });
    }

    mostrar();
    saveCart();
    showToast(`Añadido: ${product.nombre} al carrito ✔️`, "success");
    toggleCarrito(true);
}

function cambiarCantidad(index, delta) {
    carrito[index].qty += delta;
    if (carrito[index].qty <= 0) {
        eliminar(index);
    } else {
        mostrar();
        saveCart();
    }
}

function eliminar(index) {
    const name = carrito[index].nombre;
    carrito.splice(index, 1);
    mostrar();
    saveCart();
    showToast(`Removido: ${name} del carrito`, "warning");
}

function applyCoupon() {
    const code = document.getElementById("couponInput").value.trim().toUpperCase();
    const msg = document.getElementById("couponMessage");
    
    if (code === "WELCOME10") {
        couponApplied = true;
        discountMultiplier = 0.9;
        msg.innerText = "¡Cupón WELCOME10 aplicado! 10% de descuento.";
        msg.className = "text-xs font-bold mt-1 px-1 text-emerald-400";
        msg.classList.remove("hidden");
        showToast("Descuento del 10% aplicado con éxito ✔️", "success");
    } else {
        couponApplied = false;
        discountMultiplier = 1.0;
        msg.innerText = "Código de cupón inválido.";
        msg.className = "text-xs font-bold mt-1 px-1 text-pink-400";
        msg.classList.remove("hidden");
        showToast("El cupón ingresado no es válido ❌", "error");
    }
    mostrar();
    saveCart();
}

function mostrar() {
    let lista = document.getElementById("lista");
    lista.innerHTML = "";

    let totalItems = 0;
    let subtotal = 0;

    carrito.forEach(item => {
        totalItems += item.qty;
        subtotal += item.precio * item.qty;
    });

    let cartCount = document.getElementById("cartCount");
    cartCount.innerText = totalItems;
    if (totalItems > 0) {
        cartCount.classList.remove("hidden");
    } else {
        cartCount.classList.add("hidden");
    }

    if (carrito.length === 0) {
        lista.innerHTML = `
        <div class="flex flex-col items-center justify-center h-64 text-slate-500">
            <svg class="w-16 h-16 mb-4 opacity-30 text-indigo-400 animate-pulse" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z"/>
            </svg>
            <p class="text-sm font-medium">Tu carrito está vacío</p>
        </div>`;
    } else {
        carrito.forEach((item, index) => {
            lista.innerHTML += `
            <div class="flex items-center gap-4 bg-brand-card/50 border border-brand-border/40 p-3 rounded-2xl hover:border-indigo-500/30 hover:bg-brand-card transition-all group">
                <img src="${item.imagen}" class="w-14 h-14 object-cover rounded-xl border border-brand-border/50 shrink-0" alt="${item.nombre}">
                <div class="flex-grow min-w-0">
                    <h4 class="text-sm font-bold text-white truncate">${item.nombre}</h4>
                    <p class="text-xs text-cyan-400 font-semibold">$${item.precio}</p>
                    
                    <div class="flex items-center gap-2 mt-1">
                        <button onclick="cambiarCantidad(${index}, -1)" class="w-5 h-5 bg-brand-border hover:bg-brand-border/80 text-white rounded flex items-center justify-center text-xs transition-colors">-</button>
                        <span class="text-xs font-bold text-slate-300 w-4 text-center">${item.qty}</span>
                        <button onclick="cambiarCantidad(${index}, 1)" class="w-5 h-5 bg-brand-border hover:bg-brand-border/80 text-white rounded flex items-center justify-center text-xs transition-colors">+</button>
                    </div>
                </div>
                <div class="text-right shrink-0 flex flex-col items-end gap-2">
                    <span class="text-sm font-extrabold text-white">$${item.precio * item.qty}</span>
                    <button onclick="eliminar(${index})" class="p-1.5 text-slate-500 hover:text-pink-500 hover:bg-pink-500/10 rounded-lg transition-all" title="Eliminar artículo">
                        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/>
                        </svg>
                    </button>
                </div>
            </div>`;
        });
    }

    let discount = 0;
    if (couponApplied) {
        discount = subtotal * 0.1;
        document.getElementById("couponDiscountRow").classList.remove("hidden");
        document.getElementById("couponDiscountValue").innerText = `-$${discount.toFixed(2)}`;
    } else {
        document.getElementById("couponDiscountRow").classList.add("hidden");
    }

    let shipping = 0;
    if (subtotal > 0 && subtotal < 100) {
        shipping = 10;
        document.getElementById("shippingPrice").innerText = "$10.00";
    } else if (subtotal >= 100) {
        shipping = 0;
        document.getElementById("shippingPrice").innerText = "Gratis";
    } else {
        document.getElementById("shippingPrice").innerText = "$0.00";
    }

    let grandTotal = (subtotal - discount) + shipping;

    document.getElementById("subtotalPrice").innerText = `$${subtotal.toFixed(2)}`;
    document.getElementById("total").innerText = grandTotal.toFixed(2);
}

async function pagar() {
    if (carrito.length === 0) {
        showToast("El carrito está vacío ❌", "error");
        return;
    }

    const btnPagar = document.getElementById("btnPagar");
    const originalBtnHTML = btnPagar ? btnPagar.innerHTML : "Pagar ahora";
    
    if (btnPagar) {
        btnPagar.disabled = true;
        btnPagar.innerHTML = `
            <svg class="animate-spin h-5 w-5 text-white mr-2" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
            Procesando...
        `;
    }

    try {
        const createResponse = await fetch(API_BASE_URL, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            }
        });

        if (!createResponse.ok) {
            throw new Error(`No se pudo crear la orden (Status: ${createResponse.status})`);
        }

        const orderDTO = await createResponse.json();
        const orderId = orderDTO.orderId;

        for (const item of carrito) {
            const itemResponse = await fetch(`${API_BASE_URL}/${orderId}/items`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    productoId: item.id,
                    cantidad: item.qty
                })
            });

            if (!itemResponse.ok) {
                throw new Error(`Error al agregar producto: ${item.nombre} (Status: ${itemResponse.status})`);
            }
        }

        const confirmResponse = await fetch(`${API_BASE_URL}/${orderId}/confirm`, {
            method: "POST"
        });

        if (!confirmResponse.ok) {
            throw new Error(`Error al confirmar la orden #${orderId} (Status: ${confirmResponse.status})`);
        }

        const totalPagar = document.getElementById("total").innerText;
        document.getElementById("checkoutTotal").innerText = "$" + totalPagar;
        document.getElementById("checkoutOrderId").innerText = "#TS-" + orderId;
        
        toggleCarrito(false);
        openCheckoutModal();
        showToast("¡Orden procesada y confirmada con éxito! ✔️", "success");

        carrito = [];
        couponApplied = false;
        discountMultiplier = 1.0;
        document.getElementById("couponInput").value = "";
        const couponMessage = document.getElementById("couponMessage");
        if (couponMessage) couponMessage.classList.add("hidden");
        saveCart();
        mostrar();

    } catch (error) {
        console.error("Error al procesar el pago:", error);
        showToast(`Error al procesar el pago: ${error.message} ❌`, "error");
    } finally {
        if (btnPagar) {
            btnPagar.disabled = false;
            btnPagar.innerHTML = originalBtnHTML;
        }
    }
}

function toggleCarrito(show) {
    const backdrop = document.getElementById("cartBackdrop");
    const panel = document.getElementById("cartPanel");
    const container = document.getElementById("carritoDrawer");

    if (show) {
        container.classList.remove("pointer-events-none");
        backdrop.classList.remove("hidden");
        void backdrop.offsetWidth;
        backdrop.classList.add("opacity-100");
        panel.classList.remove("translate-x-full");
    } else {
        backdrop.classList.remove("opacity-100");
        panel.classList.add("translate-x-full");
        setTimeout(() => {
            backdrop.classList.add("hidden");
            container.classList.add("pointer-events-none");
        }, 300);
    }
}

function openCheckoutModal() {
    const modal = document.getElementById("checkoutModal");
    modal.classList.remove("pointer-events-none", "opacity-0");
    modal.querySelector(".relative").classList.remove("scale-95");
    modal.querySelector(".relative").classList.add("scale-100");
}

function closeCheckoutModal() {
    const modal = document.getElementById("checkoutModal");
    modal.classList.add("pointer-events-none", "opacity-0");
    modal.querySelector(".relative").classList.add("scale-95");
    modal.querySelector(".relative").classList.remove("scale-100");
}

function openEditModal(index, u) {
    const modal = document.getElementById("editModal");
    document.getElementById("editIndex").value = index;
    document.getElementById("editNombre").value = u.nombre;
    document.getElementById("editCorreo").value = u.correo;
    document.getElementById("editTelefono").value = u.telefono;
    
    document.getElementById("valEditNombre").classList.add("hidden");
    document.getElementById("valEditCorreo").classList.add("hidden");
    document.getElementById("valEditTelefono").classList.add("hidden");

    modal.classList.remove("pointer-events-none", "opacity-0");
    modal.querySelector(".relative").classList.remove("scale-95");
    modal.querySelector(".relative").classList.add("scale-100");
}

function closeEditModal() {
    const modal = document.getElementById("editModal");
    modal.classList.add("pointer-events-none", "opacity-0");
    modal.querySelector(".relative").classList.add("scale-95");
    modal.querySelector(".relative").classList.remove("scale-100");
}

function setupFormValidation() {
    document.getElementById("nombre").addEventListener("input", (e) => {
        const val = e.target.value.trim();
        const hint = document.getElementById("valNombre");
        if (val.length < 3) {
            e.target.className = "w-full pl-11 pr-4 py-3 bg-brand-deep border border-pink-500/50 focus:border-pink-500 focus:ring-1 focus:ring-pink-500 text-white rounded-xl placeholder-slate-600 outline-none transition-all duration-300";
            hint.classList.remove("hidden");
        } else {
            e.target.className = "w-full pl-11 pr-4 py-3 bg-brand-deep border border-emerald-500/50 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 text-white rounded-xl placeholder-slate-600 outline-none transition-all duration-300";
            hint.classList.add("hidden");
        }
    });

    document.getElementById("correo").addEventListener("input", (e) => {
        const val = e.target.value.trim();
        const hint = document.getElementById("valCorreo");
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(val)) {
            e.target.className = "w-full pl-11 pr-4 py-3 bg-brand-deep border border-pink-500/50 focus:border-pink-500 focus:ring-1 focus:ring-pink-500 text-white rounded-xl placeholder-slate-600 outline-none transition-all duration-300";
            hint.classList.remove("hidden");
        } else {
            e.target.className = "w-full pl-11 pr-4 py-3 bg-brand-deep border border-emerald-500/50 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 text-white rounded-xl placeholder-slate-600 outline-none transition-all duration-300";
            hint.classList.add("hidden");
        }
    });

    document.getElementById("telefono").addEventListener("input", (e) => {
        const val = e.target.value.trim();
        const hint = document.getElementById("valTelefono");
        if (val.length < 7) {
            e.target.className = "w-full pl-11 pr-4 py-3 bg-brand-deep border border-pink-500/50 focus:border-pink-500 focus:ring-1 focus:ring-pink-500 text-white rounded-xl placeholder-slate-600 outline-none transition-all duration-300";
            hint.classList.remove("hidden");
        } else {
            e.target.className = "w-full pl-11 pr-4 py-3 bg-brand-deep border border-emerald-500/50 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 text-white rounded-xl placeholder-slate-600 outline-none transition-all duration-300";
            hint.classList.add("hidden");
        }
    });

    document.getElementById("password").addEventListener("input", (e) => {
        const pass = e.target.value;
        const bar = document.getElementById("strengthBar");
        const text = document.getElementById("strengthText");
        const container = document.getElementById("strengthContainer");
        
        if (pass.length === 0) {
            container.classList.add("hidden");
            return;
        }
        
        container.classList.remove("hidden");
        let strength = 0;
        if (pass.length >= 6) strength++;
        if (pass.match(/[a-z]/) && pass.match(/[A-Z]/)) strength++;
        if (pass.match(/[0-9]/)) strength++;
        if (pass.match(/[^a-zA-Z0-9]/)) strength++;
        
        if (strength <= 1) {
            bar.style.width = "25%";
            bar.className = "h-full bg-pink-500 transition-all duration-300";
            text.innerText = "Contraseña débil ⚠️";
            text.className = "text-[10px] font-bold mt-1 text-pink-500";
        } else if (strength === 2 || strength === 3) {
            bar.style.width = "60%";
            bar.className = "h-full bg-amber-500 transition-all duration-300";
            text.innerText = "Contraseña moderada ⚙️";
            text.className = "text-[10px] font-bold mt-1 text-amber-500";
        } else {
            bar.style.width = "100%";
            bar.className = "h-full bg-emerald-500 transition-all duration-300";
            text.innerText = "Contraseña fuerte 💪";
            text.className = "text-[10px] font-bold mt-1 text-emerald-500";
        }
    });
}

function registrar() {
    let nombre = document.getElementById("nombre").value.trim();
    let correo = document.getElementById("correo").value.trim();
    let telefono = document.getElementById("telefono").value.trim();
    let password = document.getElementById("password").value;

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (nombre.length < 3 || !emailRegex.test(correo) || telefono.length < 7 || password.length === 0) {
        showToast("Por favor corrige los campos indicados en rojo ❌", "error");
        return;
    }

    let usuarios = JSON.parse(localStorage.getItem("usuarios")) || [];
    usuarios.push({ nombre, correo, telefono });
    localStorage.setItem("usuarios", JSON.stringify(usuarios));

    showToast("Cliente registrado correctamente ✔️", "success");

    const fields = ["nombre", "correo", "telefono", "password"];
    fields.forEach(fid => {
        const el = document.getElementById(fid);
        el.value = "";
        el.className = "w-full pl-11 pr-4 py-3 bg-brand-deep border border-brand-border focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 text-white rounded-xl placeholder-slate-600 outline-none transition-all duration-300";
    });

    document.getElementById("strengthContainer").classList.add("hidden");

    const tableContainer = document.getElementById("tablaUsuarios");
    if (tableContainer.innerHTML !== "") {
        verUsuarios();
    }
}

let filterUsuarioWord = "";

function handleFilterUsuarios(event) {
    filterUsuarioWord = event.target.value.toLowerCase().trim();
    renderTablaUsuarios();
}

function verUsuarios() {
    renderTablaUsuarios();
}

function renderTablaUsuarios() {
    let usuarios = JSON.parse(localStorage.getItem("usuarios")) || [];
    let contenedor = document.getElementById("tablaUsuarios");
    contenedor.innerHTML = "";

    if (usuarios.length === 0) {
        contenedor.innerHTML = `
        <div class="text-center p-8 bg-brand-card/50 border border-brand-border/60 rounded-3xl mt-6">
            <p class="text-slate-400 text-sm">No hay clientes registrados en el sistema.</p>
        </div>`;
        contenedor.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        return;
    }

    const filtered = usuarios.map((u, originalIndex) => ({ ...u, originalIndex }))
                           .filter(u => u.nombre.toLowerCase().includes(filterUsuarioWord) || 
                                        u.correo.toLowerCase().includes(filterUsuarioWord) || 
                                        u.telefono.toLowerCase().includes(filterUsuarioWord));

    let listHTML = `
    <div class="bg-brand-card border border-brand-border/65 rounded-3xl shadow-xl mt-6 overflow-hidden">
        <div class="p-6 border-b border-brand-border/60 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div>
                <h3 class="text-base font-bold text-white">Clientes Registrados</h3>
                <p class="text-xs text-slate-400 mt-0.5">${usuarios.length} clientes en total</p>
            </div>
            
            <div class="relative w-full sm:max-w-xs">
                <span class="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-500 pointer-events-none">
                    <svg class="w-4 h-4 text-cyan-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/>
                    </svg>
                </span>
                <input type="text" id="filterUsuarios" oninput="handleFilterUsuarios(event)" value="${filterUsuarioWord}" placeholder="Buscar cliente..." class="w-full pl-9 pr-4 py-2 bg-brand-deep border border-brand-border hover:border-brand-border/80 focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 text-white rounded-lg placeholder-slate-600 outline-none transition-all text-xs">
            </div>
        </div>`;

    if (filtered.length === 0) {
        listHTML += `
        <div class="text-center p-8 bg-brand-card">
            <p class="text-slate-400 text-xs">No se encontraron clientes coincidentes.</p>
        </div></div>`;
        contenedor.innerHTML = listHTML;
        contenedor.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        return;
    }

    listHTML += `
        <div class="overflow-x-auto">
            <table class="w-full text-left border-collapse min-w-[500px]">
                <thead>
                    <tr class="bg-brand-border/30 text-slate-400 text-xs uppercase tracking-wider font-bold border-b border-brand-border/40">
                        <th class="p-4">Nombre</th>
                        <th class="p-4">Correo</th>
                        <th class="p-4">Teléfono</th>
                        <th class="p-4 text-center">Acciones</th>
                    </tr>
                </thead>
                <tbody class="divide-y divide-brand-border/30 text-slate-300 text-sm">`;

    filtered.forEach(u => {
        listHTML += `
        <tr class="hover:bg-brand-border/20 transition-colors">
            <td class="p-4 font-semibold text-white">${u.nombre}</td>
            <td class="p-4 text-slate-400">${u.correo}</td>
            <td class="p-4 font-mono text-xs text-slate-400">${u.telefono}</td>
            <td class="p-4 text-center">
                <div class="flex items-center justify-center gap-2">
                    <button onclick="editarClienteTrigger(${u.originalIndex})" class="p-2 bg-cyan-500/10 text-cyan-400 hover:bg-cyan-500 hover:text-white rounded-xl border border-cyan-500/20 transition-all" title="Editar cliente">
                        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/></svg>
                    </button>
                    <button onclick="eliminarUsuario(${u.originalIndex})" class="p-2 bg-pink-500/10 text-pink-400 hover:bg-pink-500 hover:text-white rounded-xl border border-pink-500/20 transition-all" title="Eliminar cliente">
                        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>
                    </button>
                </div>
            </td>
        </tr>`;
    });

    listHTML += `
                </tbody>
            </table>
        </div>
    </div>`;

    contenedor.innerHTML = listHTML;
    contenedor.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function eliminarUsuario(i) {
    let usuarios = JSON.parse(localStorage.getItem("usuarios")) || [];
    const name = usuarios[i].nombre;
    
    if (confirm(`¿Está seguro de eliminar al cliente "${name}"?`)) {
        usuarios.splice(i, 1);
        localStorage.setItem("usuarios", JSON.stringify(usuarios));
        showToast(`Cliente "${name}" eliminado con éxito.`, "warning");
        renderTablaUsuarios();
    }
}

function editarClienteTrigger(i) {
    let usuarios = JSON.parse(localStorage.getItem("usuarios")) || [];
    openEditModal(i, usuarios[i]);
}

function guardarEdicion() {
    const i = document.getElementById("editIndex").value;
    const nombre = document.getElementById("editNombre").value.trim();
    const correo = document.getElementById("editCorreo").value.trim();
    const telefono = document.getElementById("editTelefono").value.trim();

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    
    let val = true;
    if (nombre.length < 3) {
        document.getElementById("valEditNombre").classList.remove("hidden");
        val = false;
    } else {
        document.getElementById("valEditNombre").classList.add("hidden");
    }

    if (!emailRegex.test(correo)) {
        document.getElementById("valEditCorreo").classList.remove("hidden");
        val = false;
    } else {
        document.getElementById("valEditCorreo").classList.add("hidden");
    }

    if (telefono.length < 7) {
        document.getElementById("valEditTelefono").classList.remove("hidden");
        val = false;
    } else {
        document.getElementById("valEditTelefono").classList.add("hidden");
    }

    if (!val) return;

    let usuarios = JSON.parse(localStorage.getItem("usuarios")) || [];
    usuarios[i] = { nombre, correo, telefono };
    localStorage.setItem("usuarios", JSON.stringify(usuarios));

    showToast("Cliente actualizado correctamente ✔️", "success");
    closeEditModal();
    renderTablaUsuarios();
}

function enviarMensaje() {
    const nombre = document.getElementById("contactNombre").value;
    const correo = document.getElementById("contactCorreo").value;
    const mensaje = document.getElementById("contactMensaje").value;

    if (nombre.trim() === "" || correo.trim() === "" || mensaje.trim() === "") {
        showToast("Por favor completa los campos del mensaje ❌", "error");
        return;
    }

    showToast("¡Mensaje enviado con éxito! Nos comunicaremos contigo en breve. ✉️", "success");
    
    document.getElementById("contactNombre").value = "";
    document.getElementById("contactCorreo").value = "";
    document.getElementById("contactMensaje").value = "";
}

function showToast(message, type = "success") {
    const container = document.getElementById("toastContainer");
    if (!container) return;

    const toast = document.createElement("div");
    toast.className = "p-4 rounded-2xl flex items-center gap-3 bg-brand-card border border-brand-border shadow-2xl animate-slide-in-up pointer-events-auto min-w-[280px]";
    
    let bgClass = "bg-indigo-500/10 border-indigo-500/30 text-indigo-400";
    let iconSvg = `<svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>`;
    
    if (type === "success") {
        bgClass = "bg-emerald-500/10 border-emerald-500/30 text-emerald-400";
        iconSvg = `<svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M5 13l4 4L19 7"/></svg>`;
    } else if (type === "error") {
        bgClass = "bg-pink-500/10 border-pink-500/30 text-pink-400";
        iconSvg = `<svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/></svg>`;
    } else if (type === "warning") {
        bgClass = "bg-amber-500/10 border-amber-500/30 text-amber-400";
        iconSvg = `<svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/></svg>`;
    }

    toast.innerHTML = `
        <div class="p-2 rounded-xl ${bgClass}">
            ${iconSvg}
        </div>
        <div class="flex-grow">
            <p class="text-sm font-semibold text-white">${message}</p>
        </div>
        <button onclick="this.parentElement.remove()" class="text-slate-500 hover:text-white transition-colors">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/></svg>
        </button>
    `;

    container.appendChild(toast);

    setTimeout(() => {
        toast.style.opacity = "0";
        toast.style.transform = "translateY(20px)";
        toast.style.transition = "all 0.3s ease";
        setTimeout(() => toast.remove(), 300);
    }, 4000);
}
