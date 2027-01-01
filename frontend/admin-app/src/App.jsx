import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  Outlet,
} from "react-router-dom";

import LoginPage from "./LoginPage";
import AdminDashboard from "./AdminDashboard";
import AdminLayout from "./layouts/AdminLayout";
import Orders from "./Orders";
import OrderDetails from "./OrderDetails";
import Products from "./Products";
import Categories from "./Categories";
import Customers from "./Customers";
import CustomerDetails from "./CustomerDetails";
import Payments from "./Payments";
import SalesReport from "./SalesReport";
import ReturnRequests from "./ReturnRequests";

function ProtectedAdminRoute() {
  const token = localStorage.getItem("auth_token");

  let user = null;

  try {
    user = JSON.parse(localStorage.getItem("auth_user"));
  } catch {
    user = null;
  }

  if (!token || !user || user.is_admin !== true) {
    localStorage.removeItem("auth_token");
    localStorage.removeItem("auth_user");

    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Admin Login */}
        <Route path="/login" element={<LoginPage />} />

        {/* Protected Admin Routes */}
        <Route element={<ProtectedAdminRoute />}>
          <Route element={<AdminLayout />}>
            <Route path="/" element={<AdminDashboard />} />
            <Route path="/orders" element={<Orders />} />
            <Route path="/orders/:id" element={<OrderDetails />} />
            <Route path="/products" element={<Products />} />
            <Route path="/categories" element={<Categories />} />
            <Route path="/customers" element={<Customers />} />
            <Route path="/customers/:id" element={<CustomerDetails />} />
            <Route path="/payments" element={<Payments />} />
            <Route path="/sales-report" element={<SalesReport />} />

            {/* Return Management */}
            <Route path="/return-requests" element={<ReturnRequests />} />
          </Route>
        </Route>

        {/* Invalid Routes */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
