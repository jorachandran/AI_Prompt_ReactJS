import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import axios from "axios";
import "./App.css";

export default function Login({ StatusModal }) {
  const [form, setForm] = useState({ email: "", password: "" });
  const [modal, setModal] = useState({ show: false, type: "", message: "" });
  const navigate = useNavigate();

  const showStatus = (type, message) => {
    setModal({ show: true, type, message });
  };

  const handleLogin = () => {
    axios.get("http://localhost:8080/api/users")
      .then(res => {
        const user = res.data.find(u => u.email === form.email && u.password === form.password);
        if (user) {
          localStorage.setItem("loggedUser", JSON.stringify(user));
          navigate("/chat");
        } else {
          showStatus("error", "Invalid email or password. Please try again.");
        }
      })
      .catch(err => {
        showStatus("error", "Server connection failed.");
      });
  };

  return (
    <div className="login-page-wrapper">
      <StatusModal 
        show={modal.show} 
        type={modal.type} 
        message={modal.message} 
        onClose={() => setModal({ ...modal, show: false })} 
      />
      <div className="login-card">
        <div className="login-header">
          <div className="brand-logo">✨</div>
          <h1>Welcome Back</h1>
          <p>Please enter your details to sign in.</p>
        </div>

        <div className="form-group">
          <label>Email Address</label>
          <input
            type="email"
            className="modern-input"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            placeholder="name@company.com"
          />
        </div>

        <div className="form-group">
          <div className="label-row">
            <label>Password</label>
            <span className="forgot-password">Forgot?</span>
          </div>
          <input
            type="password"
            className="modern-input"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            placeholder="••••••••"
          />
        </div>

        <button className="login-button" onClick={handleLogin}>Sign In</button>

        <div className="login-footer">
          Don't have an account? <Link to="/register">Register</Link>
        </div>
      </div>
    </div>
  );
}