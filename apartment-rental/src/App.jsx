import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './providers/AuthProvider.jsx';
import TestAuth from './pages/TestAuth.jsx';

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<TestAuth />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;