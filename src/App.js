import { useEffect, useState } from "react";
import axios from "axios";
import { BrowserRouter, Routes, Route, Link, useNavigate } from "react-router-dom";
import "./App.css";
import Login from "./Login";
import Chat from "./Chat";

// Custom Animated Alert Component (PhonePe Style)
function StatusModal({ show, type, message, onClose }) {
  if (!show) return null;
  return (
    <div className="status-modal-overlay">
      <div className={`status-modal-card ${type}`}>
        <div className="status-icon-wrapper">
          {type === "success" ? (
            <div className="success-checkmark"><div className="check-icon"></div></div>
          ) : (
            <div className="error-cross"><div className="cross-icon"></div></div>
          )}
        </div>
        <h2>{type === "success" ? "Success!" : "Action Failed"}</h2>
        <p>{message}</p>
        <button className="status-close-btn" onClick={onClose}>Done</button>
      </div>
    </div>
  );
}

function Register() {
  const navigate = useNavigate(); 
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: ""
  });

  const [modal, setModal] = useState({ show: false, type: "", message: "" });

  const showStatus = (type, message) => {
    setModal({ show: true, type, message });
  };

  // Redirect logic when clicking "Done"
  const handleModalClose = () => {
    if (modal.type === "success") {
      setModal({ ...modal, show: false });
      navigate("/"); // Redirect to Login page (default route)
    } else {
      setModal({ ...modal, show: false });
    }
  };

  const saveUser = () => {
    if (!form.name || !form.email || !form.password) {
      showStatus("error", "Please fill all required fields before proceeding.");
      return;
    }

    if (form.password !== form.confirmPassword) {
      showStatus("error", "Password and Confirm Password do not match.");
      return;
    }

    const payload = {
      name: form.name,
      email: form.email,
      password: form.password
    };

    axios.post("http://localhost:8080/api/users", payload)
      .then(res => {
        showStatus("success", "User registered successfully! You can now sign in.");
        setForm({ name: "", email: "", password: "", confirmPassword: "" });
      })
      .catch(err => {
        showStatus("error", "Registration failed. Please check your connection.");
      });
  };

  return (
    <div className="login-page-wrapper">
      <StatusModal 
        show={modal.show} 
        type={modal.type} 
        message={modal.message} 
        onClose={handleModalClose} 
      />
      <div className="login-card">
        <div className="login-header">
          <h1>Create Account</h1>
          <p>Join our platform to start chatting.</p>
        </div>

        <div className="form-grid">
          <div className="form-group">
            <label>Full Name</label>
            <input
              className="modern-input"
              value={form.name}
              onChange={e => setForm({ ...form, name: e.target.value })}
              placeholder="Your Name"
            />
          </div>

          <div className="form-group">
            <label>Email Address</label>
            <input
              className="modern-input"
              value={form.email}
              onChange={e => setForm({ ...form, email: e.target.value })}
              placeholder="name@example.com"
            />
          </div>

          <div className="form-group">
            <label>Password</label>
            <input
              type="password"
              className="modern-input"
              value={form.password}
              onChange={e => setForm({ ...form, password: e.target.value })}
              placeholder="••••••••"
            />
          </div>

          <div className="form-group">
            <label>Confirm Password</label>
            <input
              type="password"
              className="modern-input"
              value={form.confirmPassword}
              onChange={e => setForm({ ...form, confirmPassword: e.target.value })}
              placeholder="••••••••"
            />
          </div>
        </div>

        <button className="login-button" onClick={saveUser}>Register</button>

        <div className="login-footer">
          Already have an account? <Link to="/">Sign In</Link>
        </div>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Login is now the default path (/) */}
        <Route path="/" element={<Login StatusModal={StatusModal} />} />
        <Route path="/register" element={<Register />} />
        <Route path="/chat" element={<Chat />} />
      </Routes>
    </BrowserRouter>
  );
}