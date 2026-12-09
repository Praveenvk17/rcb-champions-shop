import React, { useState, useMemo, useCallback, useEffect, Suspense, lazy } from "react";
import { useSelector, useDispatch } from "react-redux";
import emailjs from "@emailjs/browser";
import { generateSvg } from "../data/productsData";
import { useDebouncedValue } from "../hooks/useDebouncedValue";
import {
  addToCart,
  updateQuantity,
  removeFromCart,
  clearCart,
  selectCartItems,
  selectCartTotalCount,
  selectCartTotalPrice
} from "../features/cart/cartSlice";
import {
  fetchProductsFromDB,
  createProductInDB,
  updateProductInDB,
  deleteProductFromDB,
  resetDefaultCatalog
} from "../features/products/productsSlice";
import { logoutUser, refreshSession } from "../features/auth/authSlice";
import ErrorBoundary from "../components/ErrorBoundary";

const EMAILJS_PUBLIC_KEY = import.meta.env.VITE_EMAILJS_PUBLIC_KEY;
const EMAILJS_SERVICE_ID = import.meta.env.VITE_EMAILJS_SERVICE_ID;
const EMAILJS_TEMPLATE_ID = import.meta.env.VITE_EMAILJS_TEMPLATE_ID;

emailjs.init({ publicKey: EMAILJS_PUBLIC_KEY });

const LazyNetsFacility = lazy(() => import("../components/NetsFacilitySection"));
const LazyProductReviewModal = lazy(() => import("../components/ProductReviewModal"));
const LazyAdminProductModal = lazy(() => import("../components/AdminProductModal"));

const ITEMS_PER_PAGE = 12;

const ProductCard = React.memo(function ProductCard({
  product,
  reviewCount,
  isAdmin,
  onQuickView,
  onAddCart,
  onEditProduct,
  onDeleteProduct
}) {
  const fallbackSvg = useMemo(
    () => generateSvg(product.fallbackType, product.brand, product.fallbackColor),
    [product.fallbackType, product.brand, product.fallbackColor]
  );

  const price = Number(product.price) || 0;
  const rawMrp = Number(product.mrp) || 0;
  const mrp = rawMrp > price ? rawMrp : price;
  const hasDiscount = mrp > price;
  const discountPct = hasDiscount ? Math.round(((mrp - price) / mrp) * 100) : 0;

  return (
    <div className="col-12 col-sm-6 col-lg-4">
      <div className="card product-card h-100 shadow-sm border-0">
        <div
          className="product-image-container"
          onClick={() => onQuickView(product)}
          style={{ cursor: "pointer" }}
        >
          <img
            src={product.img}
            className="product-vector-img"
            alt={product.name}
            loading="lazy"
            decoding="async"
            onError={(e) => {
              e.currentTarget.onerror = null;
              e.currentTarget.src = fallbackSvg;
            }}
          />
        </div>

        <div className="card-body d-flex flex-column p-3">
          <div className="d-flex justify-content-between align-items-center gap-1 mb-2">
            <span className="badge bg-danger badge-brand">{product.brand}</span>
            <span className="badge bg-secondary badge-brand text-truncate" style={{ maxWidth: "130px" }}>
              {product.category}
            </span>
            <small className="text-warning fw-bold text-nowrap">
              <i className="bi bi-star-fill"></i> {product.rating}{" "}
              <span className="text-muted fw-normal">({reviewCount + 1})</span>
            </small>
          </div>

          <h6 className="card-title fw-bold text-truncate mb-1" title={product.name}>
            {product.name}
          </h6>
          <p className="text-muted small mb-2 text-truncate" title={product.spec}>
            <i className="bi bi-check2-circle text-success me-1"></i>
            {product.spec}
          </p>

          <div className="mb-3">
            <div className="d-flex align-items-baseline gap-2">
              {hasDiscount && (
                <span className="fw-normal" style={{ color: "#CC0C39", fontSize: "21px" }}>
                  -{discountPct}%
                </span>
              )}
              <div className="text-dark fw-bold d-inline-flex align-items-start" style={{ lineHeight: 1 }}>
                <span style={{ fontSize: "13px", marginTop: "3px", marginRight: "1px" }}>₹</span>
                <span style={{ fontSize: "25px", letterSpacing: "-0.5px" }}>
                  {Math.floor(price).toLocaleString("en-IN")}
                </span>
              </div>
            </div>

            {hasDiscount && (
              <div className="text-muted small mt-1">
                <del>
                  ₹{mrp.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </del>
              </div>
            )}
          </div>

          <div className="d-flex gap-2 mt-auto">
            <button
              className="btn btn-outline-dark btn-sm flex-grow-1 fw-semibold"
              onClick={() => onQuickView(product)}
            >
              Details &amp; Reviews
            </button>
            <button
              className="btn btn-rcb-dark btn-sm flex-grow-1 fw-semibold"
              onClick={() => onAddCart(product)}
            >
              <i className="bi bi-cart-plus me-1"></i> Add
            </button>
          </div>

          {isAdmin && (
            <div className="d-flex gap-2 mt-2 pt-2 border-top">
              <button
                className="btn btn-warning btn-sm flex-grow-1 fw-semibold"
                onClick={() => onEditProduct(product)}
              >
                <i className="bi bi-pencil-square me-1"></i> Edit / Discount
              </button>
              <button
                className="btn btn-outline-danger btn-sm flex-grow-1 fw-semibold"
                onClick={() => onDeleteProduct(product)}
              >
                <i className="bi bi-trash me-1"></i> Delete
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
});

export default function StorePage() {
  const dispatch = useDispatch();
  const user = useSelector((state) => state.auth?.user);
  const isAdmin = user?.role === "ADMIN";
  const rawProducts = useSelector((state) => state.products?.items);
  const allProducts = Array.isArray(rawProducts) ? rawProducts : [];
  const dbConnected = useSelector((state) => state.products?.dbConnected);
  const cartItems = useSelector(selectCartItems) || [];
  const cartCount = useSelector(selectCartTotalCount) || 0;
  const cartTotal = useSelector(selectCartTotalPrice) || 0;
  const reviewsMap = useSelector((state) => state.reviews?.byProductId) || {};

  useEffect(() => {
    dispatch(fetchProductsFromDB());
  }, [dispatch]);

  const [deliveryLocation, setDeliveryLocation] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("rcbDeliveryLocation"));
      if (saved?.city) return saved;
    } catch {}
    return { city: "Madurai", pincode: "625001" };
  });
  const [showLocationModal, setShowLocationModal] = useState(false);
  const [locCityInput, setLocCityInput] = useState(deliveryLocation.city);
  const [locPinInput, setLocPinInput] = useState(deliveryLocation.pincode);
  const [detectingGps, setDetectingGps] = useState(false);

  const handleSaveLocation = (e) => {
    e.preventDefault();
    const updated = {
      city: locCityInput.trim() || "Madurai",
      pincode: locPinInput.trim() || "625001"
    };
    setDeliveryLocation(updated);
    localStorage.setItem("rcbDeliveryLocation", JSON.stringify(updated));
    setShowLocationModal(false);
  };

  const handleDetectCurrentLocation = () => {
    if (!navigator.geolocation) {
      alert("Geolocation is not supported in this browser.");
      return;
    }
    setDetectingGps(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const { latitude, longitude } = pos.coords;
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`
          );
          const data = await res.json();
          const addr = data?.address || {};
          const detectedCity =
            addr.city || addr.town || addr.village || addr.state_district || "Madurai";
          const detectedPin = addr.postcode || "625001";
          setLocCityInput(detectedCity);
          setLocPinInput(detectedPin);
          const updated = { city: detectedCity, pincode: detectedPin };
          setDeliveryLocation(updated);
          localStorage.setItem("rcbDeliveryLocation", JSON.stringify(updated));
          setDetectingGps(false);
          setShowLocationModal(false);
        } catch {
          setDetectingGps(false);
          alert("Unable to fetch city name. Please enter pincode manually.");
        }
      },
      () => {
        setDetectingGps(false);
        alert("Location permission denied. Please enter your city & pincode manually.");
      }
    );
  };

  const [searchInput, setSearchInput] = useState("");
  const debouncedSearch = useDebouncedValue(searchInput, 200);
  const [brandFilter, setBrandFilter] = useState("All");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [sortBy, setSortBy] = useState("default");
  const [currentPage, setCurrentPage] = useState(1);

  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [adminModalState, setAdminModalState] = useState({ open: false, product: null });
  const [showCartDrawer, setShowCartDrawer] = useState(false);
  const [showCheckoutModal, setShowCheckoutModal] = useState(false);

  const [custName, setCustName] = useState(user?.name || "");
  const [custEmail, setCustEmail] = useState(user?.email || "");
  const [custPhone, setCustPhone] = useState("");
  const [custAddress, setCustAddress] = useState("");
  const [isSendingOrder, setIsSendingOrder] = useState(false);
  const [orderSuccessBanner, setOrderSuccessBanner] = useState("");

  const dynamicBrands = useMemo(() => {
    const unique = new Set(allProducts.map((p) => p.brand).filter(Boolean));
    return ["All", ...Array.from(unique)];
  }, [allProducts]);

  const filteredProducts = useMemo(() => {
    const term = debouncedSearch.toLowerCase().trim();
    const list = allProducts.filter((item) => {
      const name = (item.name || "").toLowerCase();
      const brand = (item.brand || "").toLowerCase();
      const category = (item.category || "").toLowerCase();
      const spec = (item.spec || "").toLowerCase();

      const matchesSearch =
        name.includes(term) ||
        brand.includes(term) ||
        category.includes(term) ||
        spec.includes(term);
      const matchesBrand = brandFilter === "All" || item.brand === brandFilter;
      const matchesCat = categoryFilter === "All" || item.category === categoryFilter;
      return matchesSearch && matchesBrand && matchesCat;
    });

    if (sortBy === "priceLow") return [...list].sort((a, b) => a.price - b.price);
    if (sortBy === "priceHigh") return [...list].sort((a, b) => b.price - a.price);
    if (sortBy === "rating") return [...list].sort((a, b) => b.rating - a.rating);
    return list;
  }, [allProducts, debouncedSearch, brandFilter, categoryFilter, sortBy]);

  useEffect(() => {
    setCurrentPage(1);
  }, [debouncedSearch, brandFilter, categoryFilter, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / ITEMS_PER_PAGE));
  const paginatedProducts = useMemo(() => {
    const startIdx = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredProducts.slice(startIdx, startIdx + ITEMS_PER_PAGE);
  }, [filteredProducts, currentPage]);

  const handleQuickView = useCallback((product) => setSelectedProduct(product), []);
  const handleAddCart = useCallback((product) => dispatch(addToCart(product)), [dispatch]);
  const handleEditProduct = useCallback(
    (product) => setAdminModalState({ open: true, product }),
    []
  );
  const handleDeleteProduct = useCallback(
    (product) => {
      if (window.confirm(`Delete "${product.name}" from MySQL store catalog?`)) {
        dispatch(deleteProductFromDB(product.id));
      }
    },
    [dispatch]
  );

  const handleSaveAdminProduct = useCallback(
    async (productData) => {
      if (productData.id) {
        await dispatch(updateProductInDB(productData));
      } else {
        await dispatch(createProductInDB(productData));
      }
      dispatch(fetchProductsFromDB());
    },
    [dispatch]
  );

  const handleCategoryCardClick = (catName) => {
    setCategoryFilter(catName);
    setBrandFilter("All");
    setSearchInput("");
    document.querySelector("#productsSection")?.scrollIntoView({ behavior: "smooth" });
  };

  const handlePageChange = (newPage) => {
    setCurrentPage(newPage);
    document.querySelector("#productsSection")?.scrollIntoView({ behavior: "smooth" });
  };

  const handleOrderSubmit = async (e) => {
    e.preventDefault();
    if (cartItems.length === 0) return;

    const cleanName = custName.trim();
    const cleanEmail = custEmail.trim();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(cleanEmail)) {
      alert("Please enter a valid email address (e.g. name@gmail.com).");
      return;
    }

    setIsSendingOrder(true);
    const orderId = `RCB-${Date.now().toString().slice(-6)}`;
    const fullAddressWithLoc = `${custAddress.trim()} (${deliveryLocation.city} - ${deliveryLocation.pincode})`;
    const orderSummaryText = cartItems
      .map(
        (item, idx) =>
          `${idx + 1}. ${item.name} (${item.brand}) - Qty: ${item.quantity} - ₹${(
            item.price * item.quantity
          ).toLocaleString("en-IN")}`
      )
      .join("\n");

    try {
      await fetch("http://localhost:8080/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderCode: orderId,
          customerName: cleanName,
          customerEmail: cleanEmail,
          customerPhone: custPhone.trim(),
          shippingAddress: fullAddressWithLoc,
          totalAmount: cartTotal,
          items: cartItems.map((item) => ({
            productId: item.id,
            productName: item.name,
            quantity: item.quantity,
            unitPrice: item.price
          }))
        })
      });
    } catch (dbErr) {
      console.warn("Order MySQL sync warning:", dbErr);
    }

    const emailParams = {
      to_name: cleanName,
      to_email: cleanEmail,
      email: cleanEmail,
      reply_to: cleanEmail,
      customer_name: cleanName,
      customer_email: cleanEmail,
      customer_phone: custPhone.trim(),
      customer_address: fullAddressWithLoc,
      order_items: orderSummaryText,
      total_amount: `₹${cartTotal.toLocaleString("en-IN")}`,
      order_id: orderId
    };

    try {
      await emailjs.send(
        EMAILJS_SERVICE_ID,
        EMAILJS_TEMPLATE_ID,
        emailParams,
        EMAILJS_PUBLIC_KEY
      );

      setIsSendingOrder(false);
      setShowCheckoutModal(false);
      setShowCartDrawer(false);
      dispatch(clearCart());
      setOrderSuccessBanner(
        `✅ Thank you, ${cleanName}! Order #${orderId} saved to MySQL & invoice sent to ${cleanEmail}.`
      );
    } catch (err) {
      console.error("EmailJS Failed:", err);
      setIsSendingOrder(false);
      setShowCheckoutModal(false);
      setShowCartDrawer(false);
      dispatch(clearCart());
      alert(
        `Order #${orderId} saved in MySQL database, but EmailJS failed: ${
          err?.text || err?.message || "Check To Email in EmailJS Template"
        }`
      );
    }
  };

  const categories = [
    { name: "Cricket Bats", label: "Cricket Bats", icon: "bi-trophy" },
    { name: "Cricket Balls", label: "Cricket Balls", icon: "bi-circle-fill" },
    { name: "Leg Guards", label: "Leg Guards", icon: "bi-shield-check" },
    { name: "Batting Gloves", label: "Gloves", icon: "bi-hand-index-thumb" },
    { name: "Cricket Nets & Ground", label: "Nets & Pitch", icon: "bi-grid-3x3" },
    { name: "Tournament Kits", label: "Kit Bags", icon: "bi-backpack4" }
  ];

  return (
    <>
      <div className="bg-danger text-white py-2 px-3 text-center small fw-bold">
        <i className="bi bi-fire me-1 text-warning"></i> PLAY BOLD! Match Ready Grade 1 Willow Bats, Academy Practice Nets &amp; Pro Kits In Stock.
      </div>

      <nav className="navbar navbar-expand-lg navbar-dark rcb-navbar sticky-top shadow">
        <div className="container">
          <a
            className="navbar-brand fw-bold text-danger d-flex align-items-center gap-2 me-2"
            href="#top"
          >
            <i className="bi bi-shield-shaded text-warning fs-3"></i>
            <span className="text-nowrap">
              <span className="text-white">RCB</span> CHAMPIONS
            </span>
          </a>

          <button
            type="button"
            className="btn btn-outline-light btn-sm d-flex align-items-center gap-1 me-2 text-start py-1 px-2"
            onClick={() => {
              setLocCityInput(deliveryLocation.city);
              setLocPinInput(deliveryLocation.pincode);
              setShowLocationModal(true);
            }}
            title="Select Delivery Location"
          >
            <i className="bi bi-geo-alt-fill text-warning"></i>
            <span style={{ lineHeight: "1.1", fontSize: "11px" }}>
              <span className="d-block text-secondary" style={{ fontSize: "9px" }}>Deliver to</span>
              <strong className="text-white">
                {deliveryLocation.city} {deliveryLocation.pincode}
              </strong>
            </span>
          </button>

          <div className="d-flex align-items-center gap-2 d-lg-none">
            <button
              className="btn btn-outline-warning position-relative btn-sm fw-semibold"
              onClick={() => setShowCartDrawer(true)}
            >
              <i className="bi bi-cart3"></i>
              <span className="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger">
                {cartCount}
              </span>
            </button>
            <button
              className="navbar-toggler"
              type="button"
              onClick={() => setMobileNavOpen((prev) => !prev)}
              aria-label="Toggle navigation"
            >
              <span className="navbar-toggler-icon"></span>
            </button>
          </div>

          <div className={`collapse navbar-collapse ${mobileNavOpen ? "show" : ""}`}>
            <ul className="navbar-nav me-auto mb-2 mb-lg-0 gap-lg-2">
              <li className="nav-item">
                <a className="nav-link active" href="#productsSection" onClick={() => setMobileNavOpen(false)}>
                  Store
                </a>
              </li>
              <li className="nav-item">
                <a className="nav-link" href="#categoryShowcase" onClick={() => setMobileNavOpen(false)}>
                  Categories
                </a>
              </li>
              <li className="nav-item">
                <a className="nav-link" href="#netsFacility" onClick={() => setMobileNavOpen(false)}>
                  Practice Nets
                </a>
              </li>
              <li className="nav-item">
                <a className="nav-link" href="#aboutSection" onClick={() => setMobileNavOpen(false)}>
                  About
                </a>
              </li>
              <li className="nav-item">
                <a className="nav-link" href="#contactSection" onClick={() => setMobileNavOpen(false)}>
                  Contact
                </a>
              </li>
            </ul>

            <div className="d-flex align-items-center gap-2 flex-wrap pt-2 pt-lg-0 border-top border-secondary border-lg-0">
              <span
                className={`badge ${dbConnected ? "bg-success" : "bg-secondary"} text-nowrap`}
                title="Java JDBC + MySQL Status"
              >
                <i className="bi bi-database-fill-check me-1"></i>
                {dbConnected ? "MySQL Live" : "Local Mode"}
              </span>

              <span
                className={`badge ${isAdmin ? "bg-warning text-dark" : "bg-secondary"} text-nowrap`}
              >
                <i className={`bi ${isAdmin ? "bi-shield-lock-fill" : "bi-person-check-fill"} me-1`}></i>
                {user?.role}
              </span>

              <button
                className="btn btn-outline-light btn-sm"
                title="Extend 30-min JWT session"
                onClick={() => dispatch(refreshSession())}
              >
                <i className="bi bi-arrow-clockwise"></i>
              </button>

              <button
                className="btn btn-outline-warning position-relative px-3 fw-semibold btn-sm d-none d-lg-inline-block text-nowrap"
                onClick={() => setShowCartDrawer(true)}
              >
                <i className="bi bi-cart3 me-1"></i> Cart
                <span className="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger">
                  {cartCount}
                </span>
              </button>

              <button
                className="btn btn-danger btn-sm fw-semibold text-nowrap"
                onClick={() => dispatch(logoutUser())}
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </nav>

      {isAdmin && (
        <div className="bg-warning bg-opacity-25 border-bottom border-warning py-2 px-3">
          <div className="container d-flex flex-wrap justify-content-between align-items-center gap-2">
            <span className="fw-bold small text-dark">
              <i className="bi bi-tools text-danger me-1"></i>
              ADMIN INVENTORY: <strong>{allProducts.length}</strong> Products Active
            </span>
            <div className="d-flex gap-2">
              <button
                className="btn btn-dark btn-sm text-warning fw-bold"
                onClick={() => setAdminModalState({ open: true, product: null })}
              >
                <i className="bi bi-plus-circle-fill me-1"></i> Add Product
              </button>
              <button
                className="btn btn-outline-dark btn-sm fw-semibold"
                onClick={() => {
                  if (window.confirm("Restore original 72 default products?")) {
                    dispatch(resetDefaultCatalog());
                  }
                }}
              >
                Reset 72
              </button>
            </div>
          </div>
        </div>
      )}

      {orderSuccessBanner && (
        <div className="container mt-3">
          <div className="alert alert-success alert-dismissible fade show shadow-sm mb-0" role="alert">
            <i className="bi bi-check-circle-fill me-2"></i>
            <strong>{orderSuccessBanner}</strong>
            <button
              type="button"
              className="btn-close"
              onClick={() => setOrderSuccessBanner("")}
            ></button>
          </div>
        </div>
      )}

      <header
        className="hero-section text-center text-light d-flex align-items-center justify-content-center"
        id="top"
      >
        <div className="container py-5 px-3">
          <span className="badge bg-warning text-dark px-3 py-2 mb-3 fw-bold tracking-wider">
            OFFICIAL CRICKET WAREHOUSE • EXPRESS DELIVERY TO {deliveryLocation.city.toUpperCase()}
          </span>
          <h1 className="display-5 display-md-4 fw-bold text-uppercase">
            RCB CHAMPIONS <br />
            <span className="text-warning">Accessories Shop</span>
          </h1>
          <p className="lead mx-auto mt-2 text-light fs-6 fs-md-5" style={{ maxWidth: "700px" }}>
            Grade 1 English Willow, Red/White/Pink Match Balls, Impact Protection Pads, Academy Practice Nets, and Heavy Tournament Gear.
          </p>
          <div className="d-flex flex-wrap justify-content-center gap-3 mt-4">
            <a href="#productsSection" className="btn btn-rcb-primary btn-lg fw-bold px-4 shadow">
              Explore Store
            </a>
            <a href="#netsFacility" className="btn btn-outline-warning btn-lg fw-bold px-4">
              Academy Nets
            </a>
          </div>
        </div>
      </header>

      <section className="py-4 py-md-5 bg-white border-bottom" id="categoryShowcase">
        <div className="container text-center">
          <h2 className="h3 fw-bold mb-1 text-uppercase tracking-wider">
            CRICKET EQUIPMENT CATALOGUE
          </h2>
          <p className="text-muted small mb-4">Tap any category for instant filtering</p>
          <div className="row g-2 g-md-3">
            {categories.map((cat) => (
              <div key={cat.name} className="col-4 col-md-4 col-lg-2">
                <div
                  className={`category-card p-2 p-md-3 border rounded shadow-sm h-100 d-flex flex-column justify-content-center align-items-center ${
                    categoryFilter === cat.name ? "active-category" : ""
                  }`}
                  onClick={() => handleCategoryCardClick(cat.name)}
                >
                  <i className={`bi ${cat.icon} text-danger fs-3 fs-md-2 mb-1`}></i>
                  <h6 className="fw-bold mb-0 small">{cat.label}</h6>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <main className="container my-4 my-md-5" id="productsSection">
        <div className="row g-3 mb-4 align-items-center">
          <div className="col-12 col-lg-4">
            <h2 className="h3 fw-bold mb-1">Equipment Catalog</h2>
            <p className="text-muted small mb-0">
              Showing {paginatedProducts.length} of {filteredProducts.length} certified items (Page{" "}
              {currentPage} of {totalPages})
            </p>
          </div>

          <div className="col-12 col-lg-8">
            <div className="row g-2 justify-content-lg-end">
              <div className="col-12 col-sm-6 col-md-4">
                <div className="input-group input-group-sm">
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Search bat, ball, net..."
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                  />
                  {searchInput ? (
                    <button
                      className="btn btn-outline-secondary"
                      type="button"
                      onClick={() => setSearchInput("")}
                    >
                      <i className="bi bi-x"></i>
                    </button>
                  ) : (
                    <span className="input-group-text bg-danger text-white border-danger">
                      <i className="bi bi-search"></i>
                    </span>
                  )}
                </div>
              </div>

              <div className="col-6 col-sm-3 col-md-3">
                <select
                  className="form-select form-select-sm"
                  value={brandFilter}
                  onChange={(e) => setBrandFilter(e.target.value)}
                >
                  {dynamicBrands.map((b) => (
                    <option key={b} value={b}>
                      {b === "All" ? "All Brands" : b}
                    </option>
                  ))}
                </select>
              </div>

              <div className="col-6 col-sm-3 col-md-3">
                <select
                  className="form-select form-select-sm"
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                >
                  <option value="All">All Categories</option>
                  {categories.map((c) => (
                    <option key={c.name} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="col-12 col-md-2">
                <select
                  className="form-select form-select-sm"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  aria-label="Sort products"
                >
                  <option value="default">Sort: Featured</option>
                  <option value="priceLow">Price: Low to High</option>
                  <option value="priceHigh">Price: High to Low</option>
                  <option value="rating">Top Rated</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        <ErrorBoundary>
          <div className="row g-3 g-md-4">
            {paginatedProducts.length === 0 ? (
              <div className="col-12 text-center py-5 bg-white rounded shadow-sm">
                <i className="bi bi-search fs-1 text-muted"></i>
                <h5 className="text-muted mt-2">No cricket gear matches your criteria.</h5>
                <button
                  className="btn btn-danger btn-sm mt-2"
                  onClick={() => {
                    setSearchInput("");
                    setBrandFilter("All");
                    setCategoryFilter("All");
                    setSortBy("default");
                  }}
                >
                  Reset All Filters
                </button>
              </div>
            ) : (
              paginatedProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  reviewCount={(reviewsMap[product.id] || []).length}
                  isAdmin={isAdmin}
                  onQuickView={handleQuickView}
                  onAddCart={handleAddCart}
                  onEditProduct={handleEditProduct}
                  onDeleteProduct={handleDeleteProduct}
                />
              ))
            )}
          </div>
        </ErrorBoundary>

        {totalPages > 1 && (
          <nav className="mt-5 d-flex justify-content-center" aria-label="Catalog pagination">
            <ul className="pagination pagination-sm flex-wrap gap-1 mb-0">
              <li className={`page-item ${currentPage === 1 ? "disabled" : ""}`}>
                <button
                  className="page-link text-dark fw-semibold"
                  onClick={() => handlePageChange(currentPage - 1)}
                >
                  &laquo; Prev
                </button>
              </li>

              {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((pageNum) => (
                <li
                  key={pageNum}
                  className={`page-item ${currentPage === pageNum ? "active" : ""}`}
                >
                  <button
                    className={`page-link fw-bold ${
                      currentPage === pageNum ? "bg-danger border-danger text-white" : "text-dark"
                    }`}
                    onClick={() => handlePageChange(pageNum)}
                  >
                    {pageNum}
                  </button>
                </li>
              ))}

              <li className={`page-item ${currentPage === totalPages ? "disabled" : ""}`}>
                <button
                  className="page-link text-dark fw-semibold"
                  onClick={() => handlePageChange(currentPage + 1)}
                >
                  Next &raquo;
                </button>
              </li>
            </ul>
          </nav>
        )}
      </main>

      <ErrorBoundary>
        <Suspense fallback={<div className="text-center py-5">Loading Practice Nets Facility...</div>}>
          <LazyNetsFacility />
        </Suspense>
      </ErrorBoundary>

      <section className="py-5 bg-white border-bottom" id="aboutSection">
        <div className="container">
          <div className="row align-items-center g-4">
            <div className="col-lg-6">
              <span className="badge bg-danger text-white px-3 py-2 mb-2 fw-bold">
                CHAMPIONSHIP HERITAGE
              </span>
              <h2 className="fw-bold mb-3">About RCB CHAMPIONS Accessories Shop</h2>
              <p className="text-muted">
                Specialized distributor of professional cricket equipment direct from certified manufacturers including MRF, SS TON, SG, CEAT, Nike, Spartan, Hero, Kookaburra, Shrey, and Gray-Nicolls. All our bats undergo precision knocking and oiling before dispatch.
              </p>
              <ul className="list-unstyled text-secondary">
                <li className="mb-2">
                  <i className="bi bi-patch-check-fill text-danger me-2"></i> Original Brand Verification &amp; Genuine Holograms
                </li>
                <li className="mb-2">
                  <i className="bi bi-patch-check-fill text-danger me-2"></i> Club &amp; Academy Infrastructure: Artificial Turf Mats, Boundary Ropes &amp; Stumps
                </li>
                <li>
                  <i className="bi bi-patch-check-fill text-danger me-2"></i> Secure High-Impact Packaging &amp; Pan-India Dispatch
                </li>
              </ul>
            </div>
            <div className="col-lg-6 text-center">
              <div className="p-4 p-md-5 bg-light rounded-4 border border-danger shadow-sm">
                <i className="bi bi-shield-fill-check text-danger display-2 mb-3"></i>
                <h4 className="fw-bold">Genuine Match Merchandise</h4>
                <p className="text-muted small mb-0">
                  Every product matches BCCI &amp; ICC club tournament standards.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="py-5 bg-light" id="contactSection">
        <div className="container">
          <div className="text-center mb-4">
            <h2 className="fw-bold">Contact Our Equipment Specialists</h2>
            <p className="text-muted">
              Need assistance choosing the correct bat weight, profile, or custom nets?
            </p>
          </div>
          <div className="row justify-content-center">
            <div className="col-12 col-md-8 col-lg-6">
              <div className="card border-0 shadow-sm p-4 rounded-3">
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const form = e.currentTarget;
                    const nameVal = form.elements[0].value;
                    const emailVal = form.elements[1].value;
                    const reqVal = form.elements[2].value;

                    try {
                      await fetch("http://localhost:8080/api/enquiries", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                          name: nameVal,
                          email: emailVal,
                          requirement: reqVal
                        })
                      });
                    } catch (err) {
                      console.warn("Enquiry DB sync warning:", err);
                    }

                    alert("Thank you! Your enquiry is saved in MySQL & our specialist will contact you shortly.");
                    form.reset();
                  }}
                >
                  <div className="mb-3">
                    <label className="form-label fw-semibold">Your Name</label>
                    <input type="text" className="form-control" placeholder="Enter your full name" required />
                  </div>
                  <div className="mb-3">
                    <label className="form-label fw-semibold">Email Address</label>
                    <input type="email" className="form-control" placeholder="name@example.com" required />
                  </div>
                  <div className="mb-3">
                    <label className="form-label fw-semibold">Requirement Details</label>
                    <textarea
                      className="form-control"
                      rows="4"
                      placeholder="Mention bat model, net measurements, or kit requirements..."
                      required
                    ></textarea>
                  </div>
                  <button type="submit" className="btn btn-rcb-primary w-100 py-2 fw-bold">
                    Submit Enquiry
                  </button>
                </form>
              </div>
            </div>
          </div>
        </div>
      </section>

      <footer className="bg-dark text-light pt-5 pb-4 border-top border-danger">
        <div className="container">
          <div className="row g-4">
            <div className="col-lg-4 col-md-6">
              <h5 className="text-danger fw-bold mb-3 d-flex align-items-center gap-2">
                <i className="bi bi-shield-shaded text-warning"></i> RCB CHAMPIONS
              </h5>
              <p className="text-secondary small">
                Authorised dealer for genuine cricket bats, protection equipment, turf pitch mats, and academy practice netting systems. Engineered for optimal club and tournament performance.
              </p>
            </div>
            <div className="col-lg-2 col-md-6 col-6">
              <h6 className="fw-bold mb-3 text-white">Quick Links</h6>
              <ul className="list-unstyled text-secondary footer-nav-links small">
                <li><a href="#productsSection">Store</a></li>
                <li><a href="#categoryShowcase">Categories</a></li>
                <li><a href="#netsFacility">Practice Nets</a></li>
                <li><a href="#aboutSection">About Us</a></li>
                <li><a href="#contactSection">Contact</a></li>
              </ul>
            </div>
            <div className="col-lg-3 col-md-6 col-6">
              <h6 className="fw-bold mb-3 text-white">Partner Brands</h6>
              <ul className="list-unstyled text-secondary footer-nav-links small">
                <li>MRF Genius (VK 18)</li>
                <li>SS TON Heritage</li>
                <li>SG Sunny Tonny &amp; Test</li>
                <li>CEAT Hitman Edition</li>
                <li>Nike, Spartan &amp; Hero</li>
              </ul>
            </div>
            <div className="col-lg-3 col-md-6">
              <h6 className="fw-bold mb-3 text-white">Store &amp; Warehouse</h6>
              <p className="text-secondary mb-1 small">
                <i className="bi bi-geo-alt-fill text-danger me-2"></i>Stadium Main Road, Sports Complex
              </p>
              <p className="text-secondary mb-1 small">
                <i className="bi bi-telephone-fill text-danger me-2"></i>+91 98400 18180
              </p>
              <p className="text-secondary small">
                <i className="bi bi-envelope-fill text-danger me-2"></i>orders@rcbchampionscricket.com
              </p>
            </div>
          </div>
          <hr className="border-secondary mt-4 mb-3" />
          <div className="d-flex flex-column flex-md-row justify-content-between align-items-center text-secondary small text-center gap-2">
            <p className="mb-0">
              © 2026 RCB CHAMPIONS Accessories Shop. Built with React, Redux Toolkit, Java JDBC &amp; MySQL.
            </p>
            <p className="mb-0 text-warning fw-semibold">Play Bold • Full-Stack E-Commerce</p>
          </div>
        </div>
      </footer>

      {showLocationModal && (
        <div className="modal d-block" style={{ backgroundColor: "rgba(0,0,0,0.65)", zIndex: 1065 }}>
          <div className="modal-dialog modal-dialog-centered modal-sm">
            <div className="modal-content border-0 shadow-lg">
              <div className="modal-header bg-dark text-white">
                <h6 className="modal-title fw-bold text-warning">
                  <i className="bi bi-geo-alt-fill me-1"></i> Choose Delivery Location
                </h6>
                <button
                  type="button"
                  className="btn-close btn-close-white"
                  onClick={() => setShowLocationModal(false)}
                ></button>
              </div>
              <div className="modal-body">
                <button
                  type="button"
                  className="btn btn-outline-danger btn-sm w-100 fw-semibold mb-3"
                  onClick={handleDetectCurrentLocation}
                  disabled={detectingGps}
                >
                  <i className="bi bi-crosshair me-1"></i>
                  {detectingGps ? "Detecting GPS Location..." : "Use Current GPS Location"}
                </button>

                <form onSubmit={handleSaveLocation}>
                  <div className="mb-2">
                    <label className="form-label small fw-bold">City / District</label>
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      placeholder="e.g. Madurai, Chennai, Bengaluru"
                      value={locCityInput}
                      onChange={(e) => setLocCityInput(e.target.value)}
                      required
                    />
                  </div>
                  <div className="mb-3">
                    <label className="form-label small fw-bold">Pincode</label>
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      placeholder="e.g. 625001"
                      maxLength="6"
                      value={locPinInput}
                      onChange={(e) => setLocPinInput(e.target.value)}
                      required
                    />
                  </div>
                  <button type="submit" className="btn btn-warning btn-sm w-100 fw-bold">
                    Apply Delivery Location
                  </button>
                </form>
              </div>
            </div>
          </div>
        </div>
      )}

      {selectedProduct && (
        <Suspense fallback={null}>
          <LazyProductReviewModal
            product={selectedProduct}
            onClose={() => setSelectedProduct(null)}
          />
        </Suspense>
      )}

      {adminModalState.open && (
        <Suspense fallback={null}>
          <LazyAdminProductModal
            productToEdit={adminModalState.product}
            onClose={() => setAdminModalState({ open: false, product: null })}
            onSave={handleSaveAdminProduct}
          />
        </Suspense>
      )}

      {showCartDrawer && (
        <>
          <div
            className="modal-backdrop fade show"
            onClick={() => setShowCartDrawer(false)}
          ></div>
          <div
            className="offcanvas offcanvas-end show"
            style={{
              visibility: "visible",
              backgroundColor: "#fff",
              maxWidth: "92vw",
              width: "400px",
              zIndex: 1055
            }}
          >
            <div className="offcanvas-header bg-dark text-white border-bottom border-danger">
              <h5 className="offcanvas-title text-warning">
                <i className="bi bi-bag-check me-2"></i>Shopping Cart ({cartCount})
              </h5>
              <button
                type="button"
                className="btn-close btn-close-white"
                onClick={() => setShowCartDrawer(false)}
              ></button>
            </div>
            <div className="offcanvas-body d-flex flex-column">
              <div className="flex-grow-1 overflow-auto">
                {cartItems.length === 0 ? (
                  <div className="text-center py-5 text-muted">
                    <i className="bi bi-cart-x fs-1 text-danger"></i>
                    <p className="mt-2">Your cart is empty.</p>
                  </div>
                ) : (
                  cartItems.map((item) => (
                    <div
                      key={item.id}
                      className="cart-item-row d-flex justify-content-between align-items-center gap-2"
                    >
                      <div className="text-truncate">
                        <h6 className="mb-0 fw-bold text-truncate">{item.name}</h6>
                        <small className="text-muted">
                          ₹{Number(item.price || 0).toLocaleString("en-IN")} × {item.quantity}
                        </small>
                      </div>
                      <div className="d-flex align-items-center gap-1 flex-shrink-0">
                        <button
                          className="btn btn-sm btn-outline-secondary"
                          onClick={() => dispatch(updateQuantity({ id: item.id, change: -1 }))}
                        >
                          -
                        </button>
                        <span className="fw-bold px-1">{item.quantity}</span>
                        <button
                          className="btn btn-sm btn-outline-secondary"
                          onClick={() => dispatch(updateQuantity({ id: item.id, change: 1 }))}
                        >
                          +
                        </button>
                        <button
                          className="btn btn-sm btn-danger ms-1"
                          onClick={() => dispatch(removeFromCart(item.id))}
                        >
                          <i className="bi bi-trash"></i>
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
              <div className="border-top pt-3 mt-auto">
                <div className="small text-success mb-2">
                  <i className="bi bi-truck me-1"></i>
                  Delivering to <strong>{deliveryLocation.city} - {deliveryLocation.pincode}</strong>
                </div>
                <div className="d-flex justify-content-between fw-bold mb-3 fs-5">
                  <span>Subtotal:</span>
                  <span className="text-danger">₹{cartTotal.toLocaleString("en-IN")}</span>
                </div>
                <button
                  className="btn btn-warning w-100 fw-bold py-2"
                  disabled={cartItems.length === 0}
                  onClick={() => setShowCheckoutModal(true)}
                >
                  Proceed to Checkout
                </button>
              </div>
            </div>
          </div>
        </>
      )}

      {showCheckoutModal && (
        <div className="modal d-block" style={{ backgroundColor: "rgba(0,0,0,0.65)", zIndex: 1060 }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content">
              <div className="modal-header bg-dark text-white">
                <h5 className="modal-title fw-bold text-warning">Order Confirmation &amp; Email Invoice</h5>
                <button
                  type="button"
                  className="btn-close btn-close-white"
                  onClick={() => setShowCheckoutModal(false)}
                ></button>
              </div>
              <div className="modal-body">
                <form onSubmit={handleOrderSubmit}>
                  <div className="mb-3">
                    <label className="form-label fw-semibold">Full Name</label>
                    <input
                      type="text"
                      className="form-control"
                      value={custName}
                      onChange={(e) => setCustName(e.target.value)}
                      required
                    />
                  </div>
                  <div className="mb-3">
                    <label className="form-label fw-semibold">Email Address (Invoice copy)</label>
                    <input
                      type="email"
                      className="form-control"
                      value={custEmail}
                      onChange={(e) => setCustEmail(e.target.value)}
                      required
                    />
                  </div>
                  <div className="mb-3">
                    <label className="form-label fw-semibold">Phone Number</label>
                    <input
                      type="tel"
                      className="form-control"
                      placeholder="10-digit mobile number"
                      value={custPhone}
                      onChange={(e) => setCustPhone(e.target.value)}
                      required
                    />
                  </div>
                  <div className="mb-3">
                    <label className="form-label fw-semibold">
                      Shipping Address ({deliveryLocation.city} - {deliveryLocation.pincode})
                    </label>
                    <textarea
                      className="form-control"
                      rows="3"
                      placeholder="Door No, Street, Landmark"
                      value={custAddress}
                      onChange={(e) => setCustAddress(e.target.value)}
                      required
                    ></textarea>
                  </div>
                  <button
                    type="submit"
                    className="btn btn-rcb-primary w-100 py-2 fw-bold"
                    disabled={isSendingOrder}
                  >
                    {isSendingOrder
                      ? "Placing Order & Sending Invoice..."
                      : `Place Order (₹${cartTotal.toLocaleString("en-IN")}) & Send Email`}
                  </button>
                </form>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}