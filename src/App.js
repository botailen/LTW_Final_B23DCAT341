import "./App.css";

import React, { useEffect, useState } from "react";
import { Grid, Typography, Paper } from "@mui/material";
import {
  BrowserRouter as Router,
  Navigate,
  Route,
  Routes,
  useNavigate,
} from "react-router-dom";

import TopBar from "./components/TopBar";
import UserDetail from "./components/UserDetail";
import UserList from "./components/UserList";
import UserPhotos from "./components/UserPhotos";
import UserComments from "./components/UserComments";
import LoginRegister from "./components/LoginRegister";
import fetchModel, { postModel } from "./lib/fetchModelData";

function AppContent() {
  const [loggedInUser, setLoggedInUser] = useState(null);
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    fetchModel("/admin/session")
      .then((res) => {
        if (active && res.data && res.data._id) {
          setLoggedInUser(res.data);
        }
      })
      .catch(() => {
        if (active) {
          setLoggedInUser(null);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const handleLoginSuccess = (user) => {
    setLoggedInUser(user);
    setRefreshTrigger((prev) => prev + 1);
    navigate(`/users/${user._id}`);
  };

  const handleLogout = async () => {
    try {
      await postModel("/admin/logout", {});
    } catch (err) {
      // Clear client state even if session already expired
    }
    setLoggedInUser(null);
    navigate("/login-register");
  };

  const handlePhotoUploaded = () => {
    setRefreshTrigger((prev) => prev + 1);
    if (loggedInUser) {
      navigate(`/photos/${loggedInUser._id}`);
    }
  };

  const handleDataChanged = () => {
    setRefreshTrigger((prev) => prev + 1);
  };

  return (
    <div>
      <Grid container spacing={2}>
        <Grid item xs={12}>
          <TopBar
            loggedInUser={loggedInUser}
            onLogout={handleLogout}
            onPhotoUploaded={handlePhotoUploaded}
          />
        </Grid>
        <div className="main-topbar-buffer" />
        <Grid item sm={3}>
          <Paper className="main-grid-item">
            <UserList
              loggedInUser={loggedInUser}
              refreshTrigger={refreshTrigger}
            />
          </Paper>
        </Grid>
        <Grid item sm={9}>
          <Paper className="main-grid-item">
            {loggedInUser ? (
              <Routes>
                <Route
                  path="/login-register"
                  element={<Navigate to={`/users/${loggedInUser._id}`} replace />}
                />
                <Route path="/users/:userId" element={<UserDetail />} />
                <Route
                  path="/photos/:userId"
                  element={
                    <UserPhotos
                      refreshTrigger={refreshTrigger}
                      onCommentAdded={handleDataChanged}
                    />
                  }
                />
                <Route path="/comments/:userId" element={<UserComments />} />
                <Route
                  path="/users"
                  element={
                    <UserList
                      loggedInUser={loggedInUser}
                      refreshTrigger={refreshTrigger}
                    />
                  }
                />
                <Route
                  path="/"
                  element={
                    <Typography variant="h6" color="text.secondary" sx={{ p: 2 }}>
                      Welcome to the Photo Sharing App! Please select a user from the sidebar.
                    </Typography>
                  }
                />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            ) : (
              <Routes>
                <Route
                  path="/login-register"
                  element={<LoginRegister onLoginSuccess={handleLoginSuccess} />}
                />
                <Route
                  path="*"
                  element={<Navigate to="/login-register" replace />}
                />
              </Routes>
            )}
          </Paper>
        </Grid>
      </Grid>
    </div>
  );
}

const App = () => {
  return (
    <Router>
      <AppContent />
    </Router>
  );
};

export default App;
