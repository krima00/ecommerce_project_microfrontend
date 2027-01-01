function Loader({ message = "Loading..." }) {
  return (
    <div className="flex min-h-[200px] items-center justify-center">
      <div className="text-center">
        <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-violet-200 border-t-violet-600"></div>

        <p className="mt-3 text-gray-600">{message}</p>
      </div>
    </div>
  );
}

export default Loader;
