import React, { useState, useEffect } from "react";
import { couponsApi, productsApi } from "../services/api";
import { useToast } from "../context/ToastContext";

export default function Coupons() {
  const { addToast } = useToast();
  const [coupons, setCoupons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [activeFilter, setActiveFilter] = useState("all");
  const [products, setProducts] = useState([]);

  // Modal State
  const [showModal, setShowModal] = useState(false);
  const [editingCoupon, setEditingCoupon] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // Form State
  const initialForm = {
    code: "",
    description: "",
    discountType: "PERCENTAGE",
    discountValue: 100,
    isStaffCoupon: true,
    freeShipping: true,
    isActive: true,
    applicableProducts: [],
    maxUses: "",
    maxUsesPerUser: 1,
    minOrderValue: 0,
    startDate: "",
    expiryDate: "",
  };
  const [formData, setFormData] = useState(initialForm);

  // Delete confirmation
  const [deleteId, setDeleteId] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchCoupons = async () => {
    try {
      setLoading(true);
      const params = {};
      if (search.trim()) params.search = search.trim();
      if (activeFilter !== "all") params.active = activeFilter;
      const res = await couponsApi.getAllAdmin(params);
      const list = res?.data?.coupons || res?.coupons || (Array.isArray(res) ? res : []);
      setCoupons(list);
    } catch (err) {
      console.error("Fetch coupons error:", err);
      addToast(err.response?.data?.message || err.message || "Failed to load coupons.", "error");
    } finally {
      setLoading(false);
    }
  };

  const fetchProducts = async () => {
    try {
      const res = await productsApi.getAll({ limit: 100 });
      const list = res?.data?.products || res?.products || (Array.isArray(res) ? res : []);
      setProducts(list);
    } catch (err) {
      console.warn("Product list fetch fallback for coupons:", err.message);
    }
  };

  useEffect(() => {
    fetchCoupons();
    fetchProducts();
  }, [activeFilter]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchCoupons();
  };

  const handleOpenCreateModal = (isStaffPreset = true) => {
    setEditingCoupon(null);
    setFormData({
      ...initialForm,
      code: isStaffPreset ? "STAFF100" : "",
      description: isStaffPreset ? "100% Free Staff Purchase Coupon" : "",
      discountType: "PERCENTAGE",
      discountValue: isStaffPreset ? 100 : 10,
      isStaffCoupon: isStaffPreset,
      freeShipping: isStaffPreset,
      maxUsesPerUser: 1,
    });
    setShowModal(true);
  };

  const handleOpenEditModal = (coupon) => {
    setEditingCoupon(coupon);
    setFormData({
      code: coupon.code || "",
      description: coupon.description || "",
      discountType: coupon.discountType || "PERCENTAGE",
      discountValue: coupon.discountValue || 0,
      isStaffCoupon: Boolean(coupon.isStaffCoupon),
      freeShipping: Boolean(coupon.freeShipping),
      isActive: Boolean(coupon.isActive),
      applicableProducts: Array.isArray(coupon.applicableProducts)
        ? coupon.applicableProducts.map((p) => (typeof p === "object" ? p._id : p))
        : [],
      maxUses: coupon.maxUses !== null && coupon.maxUses !== undefined ? coupon.maxUses : "",
      maxUsesPerUser: coupon.maxUsesPerUser || 1,
      minOrderValue: coupon.minOrderValue || 0,
      startDate: coupon.startDate ? new Date(coupon.startDate).toISOString().slice(0, 10) : "",
      expiryDate: coupon.expiryDate ? new Date(coupon.expiryDate).toISOString().slice(0, 10) : "",
    });
    setShowModal(true);
  };

  const handleToggleActive = async (id, currentStatus) => {
    try {
      await couponsApi.toggleAdmin(id);
      addToast(`Coupon status changed to ${!currentStatus ? "Active" : "Disabled"}.`, "success");
      setCoupons((prev) =>
        prev.map((c) => (c._id === id ? { ...c, isActive: !currentStatus } : c))
      );
    } catch (err) {
      addToast(err.response?.data?.message || err.message || "Failed to toggle status.", "error");
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      setDeleting(true);
      await couponsApi.deleteAdmin(deleteId);
      addToast("Coupon deleted successfully.", "success");
      setDeleteId(null);
      fetchCoupons();
    } catch (err) {
      addToast(err.response?.data?.message || err.message || "Failed to delete coupon.", "error");
    } finally {
      setDeleting(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.code.trim()) {
      addToast("Coupon code is required.", "error");
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        code: formData.code.trim().toUpperCase(),
        description: formData.description.trim(),
        discountType: formData.discountType,
        discountValue: Number(formData.discountValue),
        isStaffCoupon: Boolean(formData.isStaffCoupon),
        freeShipping: Boolean(formData.freeShipping),
        isActive: Boolean(formData.isActive),
        applicableProducts: formData.applicableProducts,
        maxUses: formData.maxUses === "" ? null : Number(formData.maxUses),
        maxUsesPerUser: formData.maxUsesPerUser ? Number(formData.maxUsesPerUser) : 1,
        minOrderValue: Number(formData.minOrderValue) || 0,
        startDate: formData.startDate ? new Date(formData.startDate) : null,
        expiryDate: formData.expiryDate ? new Date(formData.expiryDate) : null,
      };

      if (editingCoupon) {
        await couponsApi.updateAdmin(editingCoupon._id, payload);
        addToast(`Coupon '${payload.code}' updated successfully!`, "success");
      } else {
        await couponsApi.createAdmin(payload);
        addToast(`Coupon '${payload.code}' created successfully!`, "success");
      }

      setShowModal(false);
      fetchCoupons();
    } catch (err) {
      console.error("Coupon submit error:", err);
      addToast(err.response?.data?.message || err.message || "Failed to save coupon.", "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      {/* Page Header */}
      <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3 mb-4">
        <div>
          <h4 className="fw-bold text-dark mb-1">
            <i className="fa-solid fa-ticket text-primary me-2"></i>Coupon &amp; Staff Purchase System
          </h4>
          <p className="text-muted small mb-0">
            Create and manage 100% staff privilege discount codes, zero-payment vouchers, and promotional coupons.
          </p>
        </div>
        <div className="d-flex gap-2">
          <button
            className="btn btn-primary d-flex align-items-center gap-2 fw-semibold shadow-sm"
            style={{ backgroundColor: "#7c3aed", borderColor: "#7c3aed" }}
            onClick={() => handleOpenCreateModal(true)}
          >
            <i className="fa-solid fa-gift"></i>
            <span>+ Create Staff Coupon (100% Free)</span>
          </button>
          <button
            className="btn-admin-primary d-flex align-items-center gap-2"
            onClick={() => handleOpenCreateModal(false)}
          >
            <i className="fa-solid fa-plus"></i>
            <span>Add Standard Coupon</span>
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="row g-3 mb-4">
        <div className="col-sm-6 col-lg-3">
          <div className="admin-card p-3">
            <div className="d-flex justify-content-between align-items-center">
              <div>
                <span className="text-muted small fw-semibold">Total Coupons</span>
                <h4 className="fw-bold text-dark mb-0 mt-1">{coupons.length}</h4>
              </div>
              <div
                className="rounded-3 p-3 d-flex align-items-center justify-content-center"
                style={{ backgroundColor: "#f3e8ff", color: "#7c3aed", width: "48px", height: "48px" }}
              >
                <i className="fa-solid fa-ticket fs-5"></i>
              </div>
            </div>
          </div>
        </div>

        <div className="col-sm-6 col-lg-3">
          <div className="admin-card p-3">
            <div className="d-flex justify-content-between align-items-center">
              <div>
                <span className="text-muted small fw-semibold">Staff Coupons (100% Free)</span>
                <h4 className="fw-bold text-dark mb-0 mt-1">
                  {coupons.filter((c) => c.isStaffCoupon || c.discountValue === 100).length}
                </h4>
              </div>
              <div
                className="rounded-3 p-3 d-flex align-items-center justify-content-center"
                style={{ backgroundColor: "#e0e7ff", color: "#4f46e5", width: "48px", height: "48px" }}
              >
                <i className="fa-solid fa-gift fs-5"></i>
              </div>
            </div>
          </div>
        </div>

        <div className="col-sm-6 col-lg-3">
          <div className="admin-card p-3">
            <div className="d-flex justify-content-between align-items-center">
              <div>
                <span className="text-muted small fw-semibold">Active Coupons</span>
                <h4 className="fw-bold text-success mb-0 mt-1">
                  {coupons.filter((c) => c.isActive).length}
                </h4>
              </div>
              <div
                className="rounded-3 p-3 d-flex align-items-center justify-content-center"
                style={{ backgroundColor: "#dcfce7", color: "#16a34a", width: "48px", height: "48px" }}
              >
                <i className="fa-solid fa-circle-check fs-5"></i>
              </div>
            </div>
          </div>
        </div>

        <div className="col-sm-6 col-lg-3">
          <div className="admin-card p-3">
            <div className="d-flex justify-content-between align-items-center">
              <div>
                <span className="text-muted small fw-semibold">Total Redemptions</span>
                <h4 className="fw-bold text-dark mb-0 mt-1">
                  {coupons.reduce((acc, c) => acc + (c.usedCount || 0), 0)}
                </h4>
              </div>
              <div
                className="rounded-3 p-3 d-flex align-items-center justify-content-center"
                style={{ backgroundColor: "#fef3c7", color: "#d97706", width: "48px", height: "48px" }}
              >
                <i className="fa-solid fa-arrow-trend-up fs-5"></i>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="admin-card mb-4 p-3">
        <div className="row g-2 align-items-center">
          <div className="col-md-7">
            <form onSubmit={handleSearchSubmit} className="d-flex gap-2">
              <div className="input-group">
                <span className="input-group-text bg-white border-end-0">
                  <i className="fa-solid fa-magnifying-glass text-muted"></i>
                </span>
                <input
                  type="text"
                  className="form-control border-start-0 ps-0"
                  placeholder="Search by coupon code or description..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
              <button type="submit" className="btn btn-dark fw-semibold px-3">
                Search
              </button>
            </form>
          </div>
          <div className="col-md-5 d-flex justify-content-md-end gap-2">
            <select
              className="form-select w-auto"
              value={activeFilter}
              onChange={(e) => setActiveFilter(e.target.value)}
            >
              <option value="all">All Statuses</option>
              <option value="true">Active Only</option>
              <option value="false">Disabled Only</option>
            </select>
            <button
              className="btn btn-outline-secondary"
              onClick={() => {
                setSearch("");
                setActiveFilter("all");
                fetchCoupons();
              }}
              title="Refresh list"
            >
              <i className="fa-solid fa-arrows-rotate"></i>
            </button>
          </div>
        </div>
      </div>

      {/* Coupons Table */}
      <div className="admin-card p-0 overflow-hidden">
        <div className="table-responsive">
          <table className="table admin-table align-middle mb-0">
            <thead>
              <tr>
                <th>Coupon Code</th>
                <th>Discount Details</th>
                <th>Scope &amp; Shipping</th>
                <th>Usage / Limit</th>
                <th>Expiry Date</th>
                <th>Status</th>
                <th className="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="7" className="text-center py-5">
                    <div className="spinner-border text-primary spinner-border-sm me-2" role="status"></div>
                    <span className="text-muted">Loading coupons...</span>
                  </td>
                </tr>
              ) : coupons.length === 0 ? (
                <tr>
                  <td colSpan="7" className="text-center py-5">
                    <i className="fa-solid fa-ticket text-muted fs-1 mb-2 d-block"></i>
                    <p className="text-muted mb-2">No coupons found matching your criteria.</p>
                    <button
                      className="btn btn-sm btn-primary rounded-pill px-3"
                      style={{ backgroundColor: "#7c3aed", borderColor: "#7c3aed" }}
                      onClick={() => handleOpenCreateModal(true)}
                    >
                      + Create Staff Coupon (100% Free)
                    </button>
                  </td>
                </tr>
              ) : (
                coupons.map((c) => {
                  const isStaff = Boolean(c.isStaffCoupon || c.discountValue === 100);
                  const isExpired = c.expiryDate && new Date(c.expiryDate) < new Date();

                  return (
                    <tr key={c._id} style={{ opacity: c.isActive ? 1 : 0.65 }}>
                      <td>
                        <div className="d-flex align-items-center gap-2">
                          <strong className="fs-6 text-dark font-monospace bg-light px-2 py-1 rounded border">
                            {c.code}
                          </strong>
                          <button
                            type="button"
                            className="btn btn-sm btn-light p-1 border-0 text-muted"
                            title="Copy code"
                            onClick={() => {
                              navigator.clipboard.writeText(c.code);
                              addToast(`Copied ${c.code} to clipboard!`, "info");
                            }}
                          >
                            <i className="fa-regular fa-copy"></i>
                          </button>
                        </div>
                        {c.description && (
                          <div className="text-muted small mt-1" style={{ fontSize: "11px" }}>
                            {c.description}
                          </div>
                        )}
                      </td>
                      <td>
                        {isStaff ? (
                          <span className="badge text-white px-2 py-1 fw-bold" style={{ backgroundColor: "#7c3aed" }}>
                            <i className="fa-solid fa-gift me-1"></i> 100% FREE (₹0)
                          </span>
                        ) : c.discountType === "PERCENTAGE" ? (
                          <span className="badge bg-success-subtle text-success border border-success-subtle px-2 py-1 fw-bold">
                            {c.discountValue}% OFF
                          </span>
                        ) : (
                          <span className="badge bg-info-subtle text-info-emphasis border border-info-subtle px-2 py-1 fw-bold">
                            ₹{c.discountValue} FLAT OFF
                          </span>
                        )}
                        {c.minOrderValue > 0 && (
                          <div className="text-muted small mt-1" style={{ fontSize: "11px" }}>
                            Min order: ₹{c.minOrderValue}
                          </div>
                        )}
                      </td>
                      <td>
                        <div className="d-flex flex-wrap gap-1">
                          {c.isStaffCoupon && (
                            <span className="badge bg-purple text-white" style={{ fontSize: "10.5px" }}>
                              Staff Coupon
                            </span>
                          )}
                          {c.freeShipping ? (
                            <span className="badge bg-success text-white" style={{ fontSize: "10.5px" }}>
                              <i className="fa-solid fa-truck-fast me-1"></i> Free Shipping
                            </span>
                          ) : (
                            <span className="badge bg-light text-muted border" style={{ fontSize: "10.5px" }}>
                              Standard Delivery
                            </span>
                          )}
                        </div>
                        <div className="text-muted small mt-1" style={{ fontSize: "11px" }}>
                          {Array.isArray(c.applicableProducts) && c.applicableProducts.length > 0 ? (
                            <span>{c.applicableProducts.length} selected product(s)</span>
                          ) : (
                            <span>All store products</span>
                          )}
                        </div>
                      </td>
                      <td>
                        <div className="fw-semibold text-dark">
                          {c.usedCount || 0}
                          <span className="text-muted fw-normal">
                            {" "}
                            / {c.maxUses !== null && c.maxUses !== undefined ? c.maxUses : "∞"}
                          </span>
                        </div>
                        <div className="text-muted small" style={{ fontSize: "11px" }}>
                          Limit: {c.maxUsesPerUser || 1}/user
                        </div>
                      </td>
                      <td>
                        {c.expiryDate ? (
                          <div>
                            <span className={isExpired ? "text-danger fw-semibold" : "text-dark"}>
                              {new Date(c.expiryDate).toLocaleDateString("en-IN", {
                                year: "numeric",
                                month: "short",
                                day: "numeric",
                              })}
                            </span>
                            {isExpired && (
                              <span className="badge bg-danger text-white ms-1" style={{ fontSize: "9px" }}>
                                Expired
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="badge bg-light text-muted border">No Expiry</span>
                        )}
                      </td>
                      <td>
                        <div className="form-check form-switch mb-0">
                          <input
                            className="form-check-input"
                            type="checkbox"
                            role="switch"
                            checked={c.isActive}
                            onChange={() => handleToggleActive(c._id, c.isActive)}
                            title={c.isActive ? "Click to disable" : "Click to activate"}
                            style={{ cursor: "pointer" }}
                          />
                          <label className="form-check-label small ms-1">
                            {c.isActive ? (
                              <span className="text-success fw-semibold">Active</span>
                            ) : (
                              <span className="text-muted">Disabled</span>
                            )}
                          </label>
                        </div>
                      </td>
                      <td className="text-end">
                        <div className="d-flex justify-content-end gap-1">
                          <button
                            type="button"
                            className="btn btn-sm btn-light border"
                            title="Edit Coupon"
                            onClick={() => handleOpenEditModal(c)}
                          >
                            <i className="fa-solid fa-pen-to-square"></i>
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-light border text-danger"
                            title="Delete Coupon"
                            onClick={() => setDeleteId(c._id)}
                          >
                            <i className="fa-solid fa-trash-can"></i>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create / Edit Coupon Modal */}
      {showModal && (
        <div
          className="modal show d-block"
          tabIndex="-1"
          style={{ backgroundColor: "rgba(0,0,0,0.5)", zIndex: 1050 }}
        >
          <div className="modal-dialog modal-dialog-centered modal-lg">
            <div className="modal-content rounded-4 border-0 shadow">
              <div className="modal-header border-bottom px-4 pt-4 pb-3">
                <h5 className="modal-title fw-bold text-dark">
                  {editingCoupon ? (
                    <>
                      <i className="fa-solid fa-pen-to-square text-primary me-2"></i>
                      Edit Coupon: {editingCoupon.code}
                    </>
                  ) : formData.isStaffCoupon ? (
                    <>
                      <i className="fa-solid fa-gift me-2" style={{ color: "#7c3aed" }}></i>
                      Create 100% Free Staff Purchase Coupon
                    </>
                  ) : (
                    <>
                      <i className="fa-solid fa-plus text-primary me-2"></i>
                      Create New Coupon
                    </>
                  )}
                </h5>
                <button
                  type="button"
                  className="btn-close"
                  onClick={() => setShowModal(false)}
                ></button>
              </div>

              <form onSubmit={handleSubmit}>
                <div className="modal-body p-4">
                  {/* Preset Banner */}
                  {formData.isStaffCoupon && (
                    <div
                      className="p-3 mb-4 rounded-3 border d-flex align-items-center gap-3"
                      style={{ backgroundColor: "#faf5ff", borderColor: "#d8b4fe" }}
                    >
                      <i className="fa-solid fa-shield-halved fs-3" style={{ color: "#7c3aed" }}></i>
                      <div>
                        <strong style={{ color: "#581c87" }}>Staff Purchase Mode Activated</strong>
                        <p className="small mb-0 text-muted">
                          This coupon will automatically give 100% discount, zero payable amount (₹0.00), free shipping, and bypass Razorpay/COD payment gateway popups.
                        </p>
                      </div>
                    </div>
                  )}

                  <div className="row g-3">
                    {/* Code */}
                    <div className="col-md-6">
                      <label className="form-label fw-semibold text-dark small">
                        Coupon Code <span className="text-danger">*</span>
                      </label>
                      <input
                        type="text"
                        className="form-control text-uppercase font-monospace fw-bold"
                        placeholder="e.g. STAFF100"
                        value={formData.code}
                        onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                        required
                      />
                      <small className="text-muted" style={{ fontSize: "11px" }}>
                        Staff will enter this exact code during checkout.
                      </small>
                    </div>

                    {/* Description */}
                    <div className="col-md-6">
                      <label className="form-label fw-semibold text-dark small">Description</label>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="e.g. Exclusive 100% discount for internal staff"
                        value={formData.description}
                        onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                      />
                    </div>

                    {/* Discount Type */}
                    <div className="col-md-6">
                      <label className="form-label fw-semibold text-dark small">Discount Type</label>
                      <select
                        className="form-select"
                        value={formData.discountType}
                        onChange={(e) => {
                          const dt = e.target.value;
                          setFormData({
                            ...formData,
                            discountType: dt,
                            discountValue: dt === "PERCENTAGE" && formData.isStaffCoupon ? 100 : formData.discountValue,
                          });
                        }}
                      >
                        <option value="PERCENTAGE">Percentage (%)</option>
                        <option value="FIXED">Fixed Amount (₹)</option>
                      </select>
                    </div>

                    {/* Discount Value */}
                    <div className="col-md-6">
                      <label className="form-label fw-semibold text-dark small">
                        Discount Value {formData.discountType === "PERCENTAGE" ? "(%)" : "(₹)"} <span className="text-danger">*</span>
                      </label>
                      <div className="input-group">
                        <input
                          type="number"
                          min="1"
                          max={formData.discountType === "PERCENTAGE" ? "100" : undefined}
                          className="form-control fw-bold"
                          value={formData.discountValue}
                          onChange={(e) => setFormData({ ...formData, discountValue: e.target.value })}
                          required
                        />
                        <span className="input-group-text bg-light fw-bold">
                          {formData.discountType === "PERCENTAGE" ? "%" : "₹"}
                        </span>
                      </div>
                      {formData.discountType === "PERCENTAGE" && Number(formData.discountValue) === 100 && (
                        <small className="text-success fw-semibold" style={{ fontSize: "11px" }}>
                          ✓ 100% discount means the order total becomes ₹0.
                        </small>
                      )}
                    </div>

                    {/* Checkboxes: Staff & Free Shipping */}
                    <div className="col-12">
                      <div className="p-3 rounded-3 bg-light border d-flex flex-wrap gap-4">
                        <div className="form-check mb-0">
                          <input
                            className="form-check-input"
                            type="checkbox"
                            id="checkIsStaff"
                            checked={formData.isStaffCoupon}
                            onChange={(e) => {
                              const checked = e.target.checked;
                              setFormData({
                                ...formData,
                                isStaffCoupon: checked,
                                discountType: "PERCENTAGE",
                                discountValue: checked ? 100 : formData.discountValue,
                                freeShipping: checked ? true : formData.freeShipping,
                              });
                            }}
                          />
                          <label className="form-check-label fw-semibold text-dark small" htmlFor="checkIsStaff">
                            Is Staff Purchase Coupon (Enables ₹0 checkout flow)
                          </label>
                        </div>

                        <div className="form-check mb-0">
                          <input
                            className="form-check-input"
                            type="checkbox"
                            id="checkFreeShipping"
                            checked={formData.freeShipping}
                            onChange={(e) => setFormData({ ...formData, freeShipping: e.target.checked })}
                          />
                          <label className="form-check-label fw-semibold text-dark small" htmlFor="checkFreeShipping">
                            Free Shipping (Waives ₹50 / ₹100 delivery charge)
                          </label>
                        </div>

                        <div className="form-check mb-0">
                          <input
                            className="form-check-input"
                            type="checkbox"
                            id="checkIsActive"
                            checked={formData.isActive}
                            onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                          />
                          <label className="form-check-label fw-semibold text-dark small" htmlFor="checkIsActive">
                            Active (Immediately available for use)
                          </label>
                        </div>
                      </div>
                    </div>

                    {/* Limits */}
                    <div className="col-md-4">
                      <label className="form-label fw-semibold text-dark small">Max Uses Per User</label>
                      <input
                        type="number"
                        min="1"
                        className="form-control"
                        placeholder="1"
                        value={formData.maxUsesPerUser}
                        onChange={(e) => setFormData({ ...formData, maxUsesPerUser: e.target.value })}
                      />
                      <small className="text-muted" style={{ fontSize: "11px" }}>
                        Prevents a single user from repeating the coupon.
                      </small>
                    </div>

                    <div className="col-md-4">
                      <label className="form-label fw-semibold text-dark small">Total Global Limit</label>
                      <input
                        type="number"
                        min="1"
                        className="form-control"
                        placeholder="Leave empty for unlimited"
                        value={formData.maxUses}
                        onChange={(e) => setFormData({ ...formData, maxUses: e.target.value })}
                      />
                      <small className="text-muted" style={{ fontSize: "11px" }}>
                        Max times coupon can be redeemed across platform.
                      </small>
                    </div>

                    <div className="col-md-4">
                      <label className="form-label fw-semibold text-dark small">Expiry Date</label>
                      <input
                        type="date"
                        className="form-control"
                        value={formData.expiryDate}
                        onChange={(e) => setFormData({ ...formData, expiryDate: e.target.value })}
                      />
                      <small className="text-muted" style={{ fontSize: "11px" }}>
                        Leave blank for no expiration.
                      </small>
                    </div>

                    {/* Product Restrictions */}
                    <div className="col-12">
                      <label className="form-label fw-semibold text-dark small d-flex justify-content-between align-items-center">
                        <span>Applicable Products (Optional Restriction)</span>
                        {formData.applicableProducts.length > 0 && (
                          <button
                            type="button"
                            className="btn btn-link btn-sm p-0 text-danger text-decoration-none"
                            onClick={() => setFormData({ ...formData, applicableProducts: [] })}
                          >
                            Clear Selection (Apply to All)
                          </button>
                        )}
                      </label>
                      <select
                        multiple
                        className="form-select"
                        style={{ height: "120px" }}
                        value={formData.applicableProducts}
                        onChange={(e) => {
                          const selected = Array.from(e.target.selectedOptions, (opt) => opt.value);
                          setFormData({ ...formData, applicableProducts: selected });
                        }}
                      >
                        {products.map((p) => (
                          <option key={p._id} value={p._id}>
                            {p.name} ({p.sku || "No SKU"}) - ₹{p.resellerPricePaise ? p.resellerPricePaise / 100 : (p.resellerPrice || p.price)}
                          </option>
                        ))}
                      </select>
                      <small className="text-muted" style={{ fontSize: "11px" }}>
                        Hold Cmd (Mac) or Ctrl (Windows) to select multiple products. If none selected, the coupon applies to all products.
                      </small>
                    </div>
                  </div>
                </div>

                <div className="modal-footer border-top px-4 py-3">
                  <button
                    type="button"
                    className="btn btn-light border px-4"
                    onClick={() => setShowModal(false)}
                    disabled={submitting}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="btn btn-primary px-4 fw-semibold"
                    style={{ backgroundColor: formData.isStaffCoupon ? "#7c3aed" : undefined }}
                    disabled={submitting}
                  >
                    {submitting ? (
                      <>
                        <span className="spinner-border spinner-border-sm me-2" role="status"></span>
                        Saving...
                      </>
                    ) : (
                      <>
                        <i className="fa-solid fa-check me-1"></i>
                        {editingCoupon ? "Update Coupon" : "Save Coupon"}
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteId && (
        <div
          className="modal show d-block"
          tabIndex="-1"
          style={{ backgroundColor: "rgba(0,0,0,0.5)", zIndex: 1060 }}
        >
          <div className="modal-dialog modal-dialog-centered modal-sm">
            <div className="modal-content rounded-4 border-0 shadow">
              <div className="modal-body text-center p-4">
                <i className="fa-solid fa-triangle-exclamation text-danger fs-1 mb-3"></i>
                <h5 className="fw-bold text-dark">Delete Coupon?</h5>
                <p className="text-muted small mb-4">
                  Are you sure you want to delete this coupon? Existing orders using this coupon will retain their records.
                </p>
                <div className="d-flex justify-content-center gap-2">
                  <button
                    type="button"
                    className="btn btn-light border px-3"
                    onClick={() => setDeleteId(null)}
                    disabled={deleting}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger px-3 fw-semibold"
                    onClick={handleDelete}
                    disabled={deleting}
                  >
                    {deleting ? "Deleting..." : "Delete"}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
