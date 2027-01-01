import { Link, useLocation } from "react-router-dom";

function Sidebar() {
  const location = useLocation();

  const menuItems = [
    { name: "Dashboard", path: "/", icon: "📊" },
    { name: "Orders", path: "/orders", icon: "📦" },
    { name: "Products", path: "/products", icon: "🛍️" },
    { name: "Categories", path: "/categories", icon: "📁" },
    { name: "Customers", path: "/customers", icon: "👥" },
    { name: "Payments", path: "/payments", icon: "💳" },
    { name: "Sales Report", path: "/sales-report", icon: "📈" },
    { name: "Return Requests", path: "/return-requests", icon: "↩️" },
  ];

  return (
    <aside className="min-h-screen w-64 bg-slate-900 p-5 text-white">
      <h2 className="mb-10 text-2xl font-bold">Admin Panel</h2>

      <nav className="space-y-2">
        {menuItems.map((item) => (
          <Link
            key={item.path}
            to={item.path}
            className={`flex items-center gap-3 rounded-lg p-3 transition ${
              location.pathname === item.path
                ? "bg-violet-600 text-white"
                : "text-gray-300 hover:bg-slate-800"
            }`}
          >
            <span>{item.icon}</span>
            <span>{item.name}</span>
          </Link>
        ))}
      </nav>
    </aside>
  );
}

export default Sidebar;
