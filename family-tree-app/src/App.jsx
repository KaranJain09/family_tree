import { BrowserRouter as Router, Routes, Route, Link, useLocation } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import './App.css';
import Welcome from './components/Welcome';
import CreateTree from './components/CreateTree';
import TreeView from './components/TreeView';
import MergeTree from './components/MergeTree';
import { FaTree, FaLeaf, FaHome, FaPlus, FaExchangeAlt, FaInfoCircle, FaEnvelope } from 'react-icons/fa';

// AnimatedRoutes component to handle page transitions
const AnimatedRoutes = () => {
  const location = useLocation();
  
  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname}>
        <Route path="/" element={
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.5 }}
          >
            <Welcome />
          </motion.div>
        } />
        <Route path="/create" element={
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.5 }}
          >
            <CreateTree />
          </motion.div>
        } />
        <Route path="/tree/:treeId" element={
          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.5 }}
          >
            <TreeView />
          </motion.div>
        } />
        <Route path="/merge" element={
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.5 }}
          >
            <MergeTree />
          </motion.div>
        } />
        <Route path="*" element={<Welcome />} />
      </Routes>
    </AnimatePresence>
  );
};

function App() {
  const [scrolled, setScrolled] = useState(false);

  // Handle scroll effect for header
  useEffect(() => {
    const handleScroll = () => {
      const offset = window.scrollY;
      if (offset > 50) {
        setScrolled(true);
      } else {
        setScrolled(false);
      }
    };

    window.addEventListener('scroll', handleScroll);
    return () => {
      window.removeEventListener('scroll', handleScroll);
    };
  }, []);

  return (
    <Router>
      <div className="app-container">
        <header className={`app-header ${scrolled ? 'scrolled' : ''}`}>
          <div className="header-content">
            <Link to="/" className="logo-link">
              <motion.div 
                className="logo-wrapper"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                <FaTree className="logo-icon" aria-label="Family Tree Logo" />
                <FaLeaf className="logo-leaf" aria-hidden="true" />
              </motion.div>
              <motion.h1
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2, duration: 0.8, type: "spring", stiffness: 100 }}
              >
                Family Tree Creator
              </motion.h1>
            </Link>
            <nav className="header-nav">
              <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                <Link to="/" className="nav-link"><FaHome className="nav-icon" /> Home</Link>
              </motion.div>
              <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                <Link to="/create" className="nav-link"><FaPlus className="nav-icon" /> Create Tree</Link>
              </motion.div>
              <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                <Link to="/merge" className="nav-link"><FaExchangeAlt className="nav-icon" /> Merge Trees</Link>
              </motion.div>
              <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                <Link to="/about" className="nav-link"><FaInfoCircle className="nav-icon" /> About</Link>
              </motion.div>
              <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                <Link to="/contact" className="nav-link"><FaEnvelope className="nav-icon" /> Contact</Link>
              </motion.div>
            </nav>
          </div>
          {/* <motion.p 
            className="header-subtitle"
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4, duration: 0.5 }}
          >
            Discover and preserve your family history
          </motion.p> */}
        </header>
        <main>
          <AnimatedRoutes />
        </main>
        <footer className="app-footer">
          <div className="footer-content">
            <div className="footer-branding">
              <Link to="/" className="footer-logo">
                <motion.div whileHover={{ rotate: 5 }}>
                  <FaTree aria-hidden="true" />
                </motion.div>
                <span>Family Tree Creator</span>
              </Link>
              <p>&copy; 2023 Family Tree Creator. All rights reserved.</p>
            </div>
            <div className="footer-links">
              <motion.div whileHover={{ y: -2 }}>
                <Link to="/about">About</Link>
              </motion.div>
              <motion.div whileHover={{ y: -2 }}>
                <Link to="/contact">Contact</Link>
              </motion.div>
              <motion.div whileHover={{ y: -2 }}>
                <Link to="/help">Help</Link>
              </motion.div>
              <motion.div whileHover={{ y: -2 }}>
                <Link to="/privacy">Privacy</Link>
              </motion.div>
            </div>
          </div>
        </footer>
      </div>
    </Router>
  );
}

export default App;