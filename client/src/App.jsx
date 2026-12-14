
import { useCallback, useEffect, useState } from "react";
import { apiRequest } from "./api";
import "./App.css";

import RequestForm from "./components/RequestForm";
import RequestTable from "./components/RequestTable";


const emptyForm = {
  resident_id: "",
  certificate_type_id: "",
  staff_id: "",
  request_date: new Date().toLocaleDateString("en-CA"),
  purpose_of_request: "",
  request_status: "Pending",
};

function App() {
  const [requestToDelete, setRequestToDelete] = useState(null);

  const [requests, setRequests] = useState([]);
  const [residents, setResidents] = useState([]);
  const [certificateTypes, setCertificateTypes] = useState([]);
  const [staff, setStaff] = useState([]);

  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [selectedRequest, setSelectedRequest] = useState(null);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Load certificate requests from the API
  const loadRequests = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const params = new URLSearchParams();

      if (search.trim()) {
        params.set("q", search.trim());
      }

      if (statusFilter) {
        params.set("status", statusFilter);
      }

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

  // Load dropdown options
  async function loadLookups() {
    try {
      const [residentData, certificateData, staffData] =
        await Promise.all([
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
  }

  useEffect(() => {
    loadLookups();
  }, []);

  useEffect(() => {
    loadRequests();
  }, [loadRequests]);

  // Update form values
  function handleChange(event) {
    const { name, value } = event.target;

    setForm((current) => ({
      ...current,
      [name]: value,
    }));
  }

  // Reset form
  function resetForm() {
    setForm(emptyForm);
    setEditingId(null);
  }

  // Prepare a request for editing
  function startEdit(request) {
    setEditingId(request.request_id);
    setSelectedRequest(null);

    setForm({
      resident_id: String(request.resident_id),
      certificate_type_id: request.certificate_type_id,
      staff_id: request.staff_id,
      request_date: String(request.request_date).slice(0, 10),
      purpose_of_request: request.purpose_of_request || "",
      request_status: request.request_status,
    });

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  }

  // Add or update a certificate request
  async function handleSubmit(event) {
    event.preventDefault();

    setSaving(true);
    setError("");
    setSuccess("");

    const payload = {
      ...form,
      resident_id: Number(form.resident_id),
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

      resetForm();
      await loadRequests();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  // Open delete confirmation
  function handleDelete(request) {
    setRequestToDelete(request);
  }

  // Delete after confirmation
  async function confirmDelete() {
    if (!requestToDelete) return;

    const requestId = requestToDelete.request_id;

    setError("");
    setSuccess("");

    try {
      await apiRequest(`/api/requests/${requestId}`, {
        method: "DELETE",
      });

      setSuccess(
        `Certificate request #${requestId} deleted successfully.`
      );

      setRequestToDelete(null);

      if (selectedRequest?.request_id === requestId) {
        setSelectedRequest(null);
      }

      await loadRequests();
    } catch (err) {
      setError(err.message);
    }
  }

  // View request details
  async function viewDetails(request) {
    setError("");
    setSuccess("");

    try {
      const data = await apiRequest(
        `/api/requests/${request.request_id}`
      );

      const details = data.request || data.data || data;

      if (!details || !details.request_id) {
        throw new Error("Request details could not be found.");
      }

      setSelectedRequest(details);
    } catch (err) {
      setSelectedRequest(null);
      setError(err.message);
    }
  }

  // Request statistics
  const totalRequests = requests.length;

  const pendingCount = requests.filter(
    (item) => item.request_status === "Pending"
  ).length;

  const approvedCount = requests.filter(
    (item) => item.request_status === "Approved"
  ).length;

  // Scroll to the request form
  function handleNewRequest() {
    setSelectedRequest(null);
    resetForm();
    setSuccess("");
    setError("");

    setTimeout(() => {
      document.getElementById("request-form")?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }, 100);
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <div className="brand-logo">B</div>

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
              Manage and monitor residents' certificate requests.
            </p>
          </div>

          <button
            className="secondary-button"
            type="button"
            onClick={handleNewRequest}
          >
            + New Request
          </button>
        </section>

        {/* Request Statistics */}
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

        {/* Error Message */}
        {error && (
          <div className="alert alert-error" role="alert">
            <strong>Error:</strong> {error}

            <button
              type="button"
              onClick={() => setError("")}
              aria-label="Dismiss error"
            >
              ×
            </button>
          </div>
        )}

        {/* Success Message */}
        {success && (
          <div className="alert alert-success" role="status">
            {success}

            <button
              type="button"
              onClick={() => setSuccess("")}
              aria-label="Dismiss message"
            >
              ×
            </button>
          </div>
        )}

        {/* Form and Request Table */}
        <section className="content-grid">
          <RequestForm
            form={form}
            editingId={editingId}
            residents={residents}
            certificateTypes={certificateTypes}
            staff={staff}
            handleChange={handleChange}
            handleSubmit={handleSubmit}
            resetForm={resetForm}
            saving={saving}
          />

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
        </section>

        {/* Request Details */}
        {selectedRequest && (
          <section className="panel details-panel">
            <div className="panel-heading">
              <div>
                <h3>Request Details</h3>
                <p>Request #{selectedRequest.request_id}</p>
              </div>

              <button
                className="text-button"
                type="button"
                onClick={() => setSelectedRequest(null)}
              >
                Close
              </button>
            </div>

            <div className="details-grid">
              <p>
                <strong>Resident:</strong>{" "}
                {selectedRequest.resident_name}
              </p>

              <p>
                <strong>Certificate:</strong>{" "}
                {selectedRequest.certificate_name}
              </p>

              <p>
                <strong>Assigned Staff:</strong>{" "}
                {selectedRequest.staff_name}
              </p>

              <p>
                <strong>Request Date:</strong>{" "}
                {selectedRequest.request_date}
              </p>

              <p>
                <strong>Status:</strong>{" "}
                {selectedRequest.request_status}
              </p>

              <p>
                <strong>Purpose:</strong>{" "}
                {selectedRequest.purpose_of_request}
              </p>
            </div>
          </section>
        )}

        {/* Delete Confirmation Modal */}
        {requestToDelete && (
          <div className="modal-overlay">
            <div
              className="delete-modal"
              role="alertdialog"
              aria-modal="true"
              aria-labelledby="delete-title"
              aria-describedby="delete-description"
            >
              <div className="delete-icon">!</div>

              <h3 id="delete-title">Confirm Deletion</h3>

              <p id="delete-description">
                Are you sure you want to delete certificate request #
                {requestToDelete.request_id}?
              </p>

              <p className="delete-warning">
                This action cannot be undone.
              </p>

              <div className="modal-actions">
                <button
                  type="button"
                  className="cancel-button"
                  onClick={() => setRequestToDelete(null)}
                >
                  Cancel
                </button>

                <button
                  type="button"
                  className="delete-button"
                  onClick={confirmDelete}
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        )}

        <footer className="footer">
          BaCReMS-CRUD · Barangay Certificate Request Management System
        </footer>
      </main>
    </div>
  );
}

export default App;
