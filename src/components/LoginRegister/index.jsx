import React, { useState } from "react";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Divider,
  Grid,
  TextField,
  Typography,
} from "@mui/material";
import { postModel } from "../../lib/fetchModelData";
import "./styles.css";

const initialRegisterForm = {
  login_name: "",
  password: "",
  confirmPassword: "",
  first_name: "",
  last_name: "",
  location: "",
  description: "",
  occupation: "",
};

/**
 * LoginRegister view component - Handles user login and new user registration.
 */
function LoginRegister({ onLoginSuccess }) {
  const [loginName, setLoginName] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [loginSubmitting, setLoginSubmitting] = useState(false);

  const [regForm, setRegForm] = useState(initialRegisterForm);
  const [regError, setRegError] = useState("");
  const [regSuccess, setRegSuccess] = useState("");
  const [regSubmitting, setRegSubmitting] = useState(false);

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setLoginError("");

    if (!loginName.trim()) {
      setLoginError("Please enter your login name.");
      return;
    }
    if (!loginPassword) {
      setLoginError("Please enter your password.");
      return;
    }

    setLoginSubmitting(true);
    try {
      const res = await postModel("/admin/login", {
        login_name: loginName.trim(),
        password: loginPassword,
      });
      if (onLoginSuccess) {
        onLoginSuccess(res.data);
      }
    } catch (err) {
      setLoginError(err.message || "Login failed. Please try again.");
    } finally {
      setLoginSubmitting(false);
    }
  };

  const handleRegChange = (field) => (e) => {
    setRegForm((prev) => ({ ...prev, [field]: e.target.value }));
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setRegError("");
    setRegSuccess("");

    if (!regForm.login_name.trim()) {
      setRegError("Login name is required.");
      return;
    }
    if (!regForm.first_name.trim()) {
      setRegError("First name is required.");
      return;
    }
    if (!regForm.last_name.trim()) {
      setRegError("Last name is required.");
      return;
    }
    if (!regForm.password) {
      setRegError("Password is required.");
      return;
    }
    if (regForm.password !== regForm.confirmPassword) {
      setRegError("Passwords do not match. Both password fields must be identical.");
      return;
    }

    setRegSubmitting(true);
    try {
      const res = await postModel("/user", {
        login_name: regForm.login_name.trim(),
        password: regForm.password,
        first_name: regForm.first_name.trim(),
        last_name: regForm.last_name.trim(),
        location: regForm.location,
        description: regForm.description,
        occupation: regForm.occupation,
      });
      setRegSuccess(
        `Account created for "${res.data.login_name}". You can now sign in.`
      );
      setRegForm(initialRegisterForm);
    } catch (err) {
      setRegError(err.message || "Registration failed. Please check your inputs.");
    } finally {
      setRegSubmitting(false);
    }
  };

  return (
    <Box className="login-register-container" sx={{ p: 2, height: "100%", overflowY: "auto" }}>
      <Grid container spacing={3}>
        {/* Login Section */}
        <Grid item xs={12} md={5}>
          <Card variant="outlined" sx={{ borderRadius: 2, boxShadow: 1 }}>
            <CardContent sx={{ p: 3 }}>
              <Typography variant="h5" sx={{ fontWeight: 600, mb: 1 }}>
                Login
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                Sign in with your login name and password.
              </Typography>
              <Divider sx={{ mb: 2.5 }} />

              {loginError && (
                <Alert severity="error" sx={{ mb: 2 }}>
                  {loginError}
                </Alert>
              )}

              <Box component="form" onSubmit={handleLoginSubmit} noValidate>
                <TextField
                  label="Login Name"
                  fullWidth
                  required
                  margin="normal"
                  value={loginName}
                  onChange={(e) => setLoginName(e.target.value)}
                  autoComplete="username"
                />
                <TextField
                  label="Password"
                  type="password"
                  fullWidth
                  required
                  margin="normal"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  autoComplete="current-password"
                />
                <Button
                  type="submit"
                  variant="contained"
                  color="primary"
                  fullWidth
                  disabled={loginSubmitting}
                  sx={{ mt: 2, textTransform: "none", fontWeight: 600 }}
                >
                  {loginSubmitting ? "Logging in..." : "Login"}
                </Button>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        {/* Registration Section */}
        <Grid item xs={12} md={7}>
          <Card variant="outlined" sx={{ borderRadius: 2, boxShadow: 1 }}>
            <CardContent sx={{ p: 3 }}>
              <Typography variant="h5" sx={{ fontWeight: 600, mb: 1 }}>
                Register New User
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                Create a new account to share photos and post comments.
              </Typography>
              <Divider sx={{ mb: 2.5 }} />

              {regError && (
                <Alert severity="error" sx={{ mb: 2 }}>
                  {regError}
                </Alert>
              )}
              {regSuccess && (
                <Alert severity="success" sx={{ mb: 2 }}>
                  {regSuccess}
                </Alert>
              )}

              <Box component="form" onSubmit={handleRegisterSubmit} noValidate>
                <Grid container spacing={2}>
                  <Grid item xs={12}>
                    <TextField
                      label="Login Name"
                      fullWidth
                      required
                      value={regForm.login_name}
                      onChange={handleRegChange("login_name")}
                    />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <TextField
                      label="Password"
                      type="password"
                      fullWidth
                      required
                      value={regForm.password}
                      onChange={handleRegChange("password")}
                      autoComplete="new-password"
                    />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <TextField
                      label="Confirm Password"
                      type="password"
                      fullWidth
                      required
                      value={regForm.confirmPassword}
                      onChange={handleRegChange("confirmPassword")}
                      autoComplete="new-password"
                    />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <TextField
                      label="First Name"
                      fullWidth
                      required
                      value={regForm.first_name}
                      onChange={handleRegChange("first_name")}
                    />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <TextField
                      label="Last Name"
                      fullWidth
                      required
                      value={regForm.last_name}
                      onChange={handleRegChange("last_name")}
                    />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <TextField
                      label="Location"
                      fullWidth
                      value={regForm.location}
                      onChange={handleRegChange("location")}
                    />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <TextField
                      label="Occupation"
                      fullWidth
                      value={regForm.occupation}
                      onChange={handleRegChange("occupation")}
                    />
                  </Grid>
                  <Grid item xs={12}>
                    <TextField
                      label="Description"
                      fullWidth
                      multiline
                      rows={2}
                      value={regForm.description}
                      onChange={handleRegChange("description")}
                    />
                  </Grid>
                </Grid>

                <Button
                  type="submit"
                  variant="contained"
                  color="secondary"
                  fullWidth
                  disabled={regSubmitting}
                  sx={{ mt: 3, textTransform: "none", fontWeight: 600 }}
                >
                  {regSubmitting ? "Registering..." : "Register Me"}
                </Button>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
}

export default LoginRegister;
