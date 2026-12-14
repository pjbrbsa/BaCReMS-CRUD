import { useCallback, useEffect, useState } from "react";
import { apiRequest } from "./api";
import "./App.css";
import bacremsLogo from "./assets/images/logo.png";

import Modal from "./components/Modal";
import RequestForm from "./components/RequestForm";
import RequestTable from "./components/RequestTable";

const emptyForm = {
  resident_id: "",
  certificate_type_id: "",
  staff_id: "",
  request_date: "",
  purpose_of_request: "",
  request_status: "Pending",
};

function todayInPhilippines() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Manila",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

function mapServerErrors(errors) {
  const fieldErrors = {};

  errors.forEach((message) => {
    const text = message.toLowerCase();
    if (text.includes("resident")) fieldErrors.resident_id = message;
    else if (text.includes("certificate type")) {
      fieldErrors.certificate_type_id = message;
    } else if (text.includes("staff")) fieldErrors.staff_id = message;
    else if (text.includes("request date")) {
      fieldErrors.request_date = message;
    } else if (text.includes("purpose")) {
      fieldErrors.purpose_of_request = message;
    } else if (text.includes("status")) {
      fieldErrors.request_status = message;
    }
  });

  return fieldErrors;
}

function App() {
  const [requests, setRequests] = useState([]);
  const [residents, setResidents] = useState([]);
  const [certificateTypes, setCertificateTypes] = useState([]);
  const [staff, setStaff] = useState([]);

  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState("");

  const [modalType, setModalType] = useState("");
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [requestToDelete, setRequestToDelete] = useState(null);
  const [viewLoading, setViewLoading] = useState(false);
  const [requestNotFound, setRequestNotFound] = useState(false);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadRequests = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set("q", search.trim());
      if (statusFilter) params.set("status", statusFilter);
      const query = params.toString();
      const data = await apiRequest(
        `/api/requests${query ? `?${query}` : ""}`
      );

      setRequests(
        Array.isArray(data) ? data : data.requests || data.data || []
      );
    } catch (err) {
      setError(err.message);
      setRequests([]);
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter]);

  const loadLookups = useCallback(async () => {
    try {
      const [residentData, certificateData, staffData] = await Promise.all([
        apiRequest("/api/residents"),
        apiRequest("/api/certificate-types"),
        apiRequest("/api/staff"),
      ]);

      setResidents(residentData);
      setCertificateTypes(certificateData);
      setStaff(staffData);
    } catch (err) {
      setError(`Could not load form options: ${err.message}`);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadLookups();
    }, 0);

    return () => window.clearTimeout(timer);
  }, [loadLookups]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadRequests();
    }, 0);

    return () => window.clearTimeout(timer);
  }, [loadRequests]);

  function clearFormState() {
    setForm(emptyForm);
    setEditingId(null);
    setFieldErrors({});
    setFormError("");
  }

  function closeModal() {
    if (saving || deleting) return;
    setModalType("");
    setSelectedRequest(null);
    setRequestToDelete(null);
    setRequestNotFound(false);
    clearFormState();
  }

  function openNewRequest() {
    clearFormState();
    setSuccess("");
    setModalType("form");
  }

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setFieldErrors((current) => ({ ...current, [name]: "" }));
    setFormError("");
  }

  function validateForm() {
    // Keep client validation aligned with the API rules.
    const errors = {};
    const today = todayInPhilippines();
    const dateIsValid =
      /^\d{4}-\d{2}-\d{2}$/.test(form.request_date) &&
      !Number.isNaN(new Date(form.request_date).getTime());
    const purpose = form.purpose_of_request.trim();

    const residentId = Number(form.resident_id);
    if (!Number.isInteger(residentId) || residentId <= 0) {
      errors.resident_id = "Select a resident.";
    }
    if (
      !form.certificate_type_id ||
      String(form.certificate_type_id).length > 10
    ) {
      errors.certificate_type_id = "Select a certificate type.";
    }
    if (!form.staff_id || String(form.staff_id).length > 10) {
      errors.staff_id = "Select assigned staff.";
    }
    if (!dateIsValid) {
      errors.request_date = "Enter a valid request date.";
    } else if (form.request_date > today) {
      errors.request_date = "Request date cannot be in the future.";
    }
    if (purpose.length < 3) {
      errors.purpose_of_request = "Purpose must be at least 3 characters.";
    } else if (purpose.length > 150) {
      errors.purpose_of_request = "Purpose must be 150 characters or less.";
    }
    if (!["Pending", "Approved"].includes(form.request_status)) {
      errors.request_status = "Choose Pending or Approved.";
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  }

  function startEdit(request) {
    setEditingId(request.request_id);
    setForm({
      resident_id: String(request.resident_id),
      certificate_type_id: String(request.certificate_type_id),
      staff_id: String(request.staff_id),
      request_date: String(request.request_date).slice(0, 10),
      purpose_of_request: request.purpose_of_request || "",
      request_status: request.request_status,
    });
    setFieldErrors({});
    setFormError("");
    setModalType("form");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setFormError("");
    if (!validateForm()) return;

    setSaving(true);
    setError("");
    setSuccess("");

    const payload = {
      ...form,
      resident_id: Number(form.resident_id),
      purpose_of_request: form.purpose_of_request.trim(),
    };

    try {
      if (editingId) {
        await apiRequest(`/api/requests/${editingId}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
        setSuccess("Certificate request updated successfully.");
      } else {
        await apiRequest("/api/requests", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        setSuccess("Certificate request added successfully.");
      }

      setModalType("");
      setSelectedRequest(null);
      clearFormState();
      await loadRequests();
    } catch (err) {
      const serverErrors = err.validationErrors || [];
      setFieldErrors(mapServerErrors(serverErrors));
      setFormError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function viewDetails(request) {
    setSuccess("");
    setFormError("");
    setSelectedRequest(null);
    setRequestNotFound(false);
    setViewLoading(true);
    setModalType("view");

    try {
      const data = await apiRequest(`/api/requests/${request.request_id}`);
      const details = data.request || data.data || data;
      if (!details || !details.request_id) {
        setRequestNotFound(true);
        return;
      }
      setSelectedRequest(details);
    } catch (err) {
      if (err.status === 404) {
        setRequestNotFound(true);
      } else {
        setFormError(err.message);
      }
    } finally {
      setViewLoading(false);
    }
  }

  function handleDelete(request) {
    setSuccess("");
    setFormError("");
    setRequestToDelete(request);
    setModalType("delete");
  }

  async function confirmDelete() {
    if (!requestToDelete) return;

    setDeleting(true);
    setFormError("");
    setError("");
    setSuccess("");
    try {
      await apiRequest(`/api/requests/${requestToDelete.request_id}`, {
        method: "DELETE",
      });
      setSuccess("Certificate request deleted successfully.");
      setModalType("");
      setRequestToDelete(null);
      await loadRequests();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setDeleting(false);
    }
  }

  const totalRequests = requests.length;
  const pendingCount = requests.filter(
    (item) => item.request_status === "Pending"
  ).length;
  const approvedCount = requests.filter(
    (item) => item.request_status === "Approved"
  ).length;

  const modalTitle =
    modalType === "form"
      ? editingId
        ? "Edit Request"
        : "Add New Request"
      : modalType === "view"
        ? "Request Details"
        : "Confirm Deletion";
  const modalDescription =
    modalType === "form"
      ? editingId
        ? "Update the request details below."
        : "Enter the certificate request details."
      : modalType === "view"
        ? "Review the information for this request."
        : "Review the request before confirming deletion.";

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <img
            className="brand-logo"
            src={bacremsLogo}
            alt="BaCReMS logo"
            width="46"
            height="46"
          />
          <div>
            <h1>BaCReMS</h1>
            <p>Barangay Certificate Request Management System</p>
          </div>
        </div>
        <span className="system-label">CRUD MANAGEMENT</span>
      </header>

      <main className="main-content">
        <section className="page-heading">
          <div>
            <p className="eyebrow">BARANGAY MANAGEMENT</p>
            <h2>Certificate Requests</h2>
            <p className="subtitle">
              Manage and monitor residents&apos; certificate requests.
            </p>
          </div>
          <button
            className="primary-button"
            type="button"
            onClick={openNewRequest}
          >
            + New Request
          </button>
        </section>

        <section className="stats-grid" aria-label="Request summary">
          <div className="stat-card">
            <span className="stat-label">Total Requests</span>
            <strong>{totalRequests}</strong>
            <span className="stat-note">Matching current filters</span>
          </div>
          <div className="stat-card">
            <span className="stat-label">Pending</span>
            <strong>{pendingCount}</strong>
            <span className="stat-note">Awaiting processing</span>
          </div>
          <div className="stat-card">
            <span className="stat-label">Approved</span>
            <strong>{approvedCount}</strong>
            <span className="stat-note">Approved requests</span>
          </div>
        </section>

        {error && (
          <div className="alert alert-error" role="alert">
            <span>{error}</span>
            <button
              type="button"
              onClick={() => setError("")}
              aria-label="Dismiss error"
            >
              ×
            </button>
          </div>
        )}

        {success && (
          <div className="alert alert-success" role="status">
            <span>{success}</span>
            <button
              type="button"
              onClick={() => setSuccess("")}
              aria-label="Dismiss success message"
            >
              ×
            </button>
          </div>
        )}

        <RequestTable
          requests={requests}
          loading={loading}
          loadRequests={loadRequests}
          viewDetails={viewDetails}
          startEdit={startEdit}
          handleDelete={handleDelete}
          search={search}
          setSearch={setSearch}
          statusFilter={statusFilter}
          setStatusFilter={setStatusFilter}
        />

        <footer className="footer">
          BaCReMS-CRUD · Barangay Certificate Request Management System
        </footer>
      </main>

      <Modal
        isOpen={Boolean(modalType)}
        title={modalTitle}
        description={modalDescription}
        onClose={closeModal}
        closeDisabled={saving || deleting}
      >
        {modalType === "form" && (
          <RequestForm
            form={form}
            editingId={editingId}
            residents={residents}
            certificateTypes={certificateTypes}
            staff={staff}
            fieldErrors={fieldErrors}
            formError={formError}
            handleChange={handleChange}
            handleSubmit={handleSubmit}
            clearForm={() => {
              setForm(emptyForm);
              setFieldErrors({});
              setFormError("");
            }}
            closeForm={closeModal}
            saving={saving}
          />
        )}

        {modalType === "view" && (
          <div className="modal-content">
            {viewLoading ? (
              <div className="state-message" role="status">
                <span className="loader" />
                Loading request details...
              </div>
            ) : requestNotFound ? (
              <div className="state-message">
                <strong>Request not found.</strong>
                <p>This request may have already been deleted.</p>
              </div>
            ) : formError ? (
              <div className="alert alert-error" role="alert">
                {formError}
              </div>
            ) : selectedRequest ? (
              <div className="details-grid">
                <p>
                  <strong>Request ID</strong>
                  <span>#{selectedRequest.request_id}</span>
                </p>
                <p>
                  <strong>Resident</strong>
                  <span>{selectedRequest.resident_name}</span>
                </p>
                <p>
                  <strong>Certificate Type</strong>
                  <span>{selectedRequest.certificate_name}</span>
                </p>
                <p>
                  <strong>Assigned Staff</strong>
                  <span>{selectedRequest.staff_name}</span>
                </p>
                <p>
                  <strong>Request Date</strong>
                  <span>{selectedRequest.request_date}</span>
                </p>
                <p>
                  <strong>Purpose</strong>
                  <span>{selectedRequest.purpose_of_request}</span>
                </p>
                <p>
                  <strong>Status</strong>
                  <span
                    className={`status-badge ${
                      selectedRequest.request_status === "Approved"
                        ? "approved"
                        : "pending"
                    }`}
                  >
                    {selectedRequest.request_status}
                  </span>
                </p>
              </div>
            ) : null}
            <div className="modal-actions">
              {selectedRequest && (
                <button
                  type="button"
                  className="secondary-button"
                  onClick={() => startEdit(selectedRequest)}
                >
                  Edit
                </button>
              )}
              <button
                type="button"
                className="secondary-button"
                onClick={closeModal}
              >
                Close
              </button>
            </div>
          </div>
        )}

        {modalType === "delete" && requestToDelete && (
          <div className="modal-content">
            <p className="delete-message">
              Delete the request for{" "}
              {requestToDelete.resident_name} —{" "}
              {requestToDelete.certificate_name}?
            </p>
            <p className="delete-warning">
              The issued certificate record, if any, will also be deleted.
            </p>
            {formError && (
              <div className="alert alert-error" role="alert">
                {formError}
              </div>
            )}
            <div className="modal-actions">
              <button
                type="button"
                className="secondary-button"
                onClick={closeModal}
                disabled={deleting}
              >
                Cancel
              </button>
              <button
                type="button"
                className="confirm-delete-button"
                onClick={confirmDelete}
                disabled={deleting}
              >
                {deleting ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

export default App;
