
const App = () => {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-3 bg-emerald-50">
      <h1 className="font-serif text-3xl text-emerald-900">MediBook</h1>
      <p className="text-sm text-emerald-700">
        Setup works: Tailwind is active and both fonts are loaded.
      </p>
      <p className="font-serif italic text-xs text-emerald-600">
        This line should look like a serif.
      </p>
    </div>
  );
};

export default App;
