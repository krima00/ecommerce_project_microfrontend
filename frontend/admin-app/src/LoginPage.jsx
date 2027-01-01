import { lazy, Suspense } from "react";

const Login = lazy(() => import("auth_app/Login"));

function LoginPage() {
  return (
    <Suspense fallback={<p className="p-6 text-center">Loading login...</p>}>
      <Login isAdmin={true} />
    </Suspense>
  );
}

export default LoginPage;
