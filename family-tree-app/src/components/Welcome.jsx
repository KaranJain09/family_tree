import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence, useScroll, useTransform } from 'framer-motion';
import './welcome.css';
import { fetchTrees, deleteTree } from '../services/api';
import { 
  FaTree, 
  FaPlus, 
  FaArrowRight, 
  FaCalendarAlt, 
  FaUsers, 
  FaSearch,
  FaSeedling,
  FaLeaf,
  FaTrashAlt,
  FaHome,
  FaHeart,
  FaMapMarkerAlt,
  FaStar,
  FaGlobe,
  FaHistory,
  FaBookOpen
} from 'react-icons/fa';

const Welcome = () => {
  const [familyTrees, setFamilyTrees] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [treeToDelete, setTreeToDelete] = useState(null);
  const [scrollY, setScrollY] = useState(0);
  const searchInputRef = useRef(null);
  const heroRef = useRef(null);
  const contentRef = useRef(null);
  const { scrollYProgress } = useScroll();
  
  // Parallax effect for hero section
  const heroOpacity = useTransform(scrollYProgress, [0, 0.2], [1, 0]);
  const heroScale = useTransform(scrollYProgress, [0, 0.2], [1, 0.9]);
  const heroY = useTransform(scrollYProgress, [0, 0.2], [0, 100]);
  
  // Scroll handler for various effects
  useEffect(() => {
    const handleScroll = () => {
      setScrollY(window.scrollY);
    };
    
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Fetch family trees
  useEffect(() => {
    const loadTrees = async () => {
      setIsLoading(true);
      try {
        const trees = await fetchTrees();
        setFamilyTrees(trees);
        setError(null);
      } catch (err) {
        console.error('Failed to fetch trees:', err);
        setError('Unable to load your family trees. Please try again later.');
        
        // Fallback to local storage or sample data
        const savedTrees = localStorage.getItem('familyTrees');
        if (savedTrees) {
          setFamilyTrees(JSON.parse(savedTrees));
        } else {
          const sampleTrees = [
            { 
              id: '1', 
              name: 'Smith Family', 
              createdAt: new Date().toISOString(), 
              rootCouple: 'John & Jane Smith', 
              memberCount: 8,
              location: 'Boston, MA'
            },
            { 
              id: '2', 
              name: 'Johnson Family', 
              createdAt: new Date().toISOString(), 
              rootCouple: 'Mike & Sarah Johnson', 
              memberCount: 5,
              location: 'Chicago, IL'
            },
            { 
              id: '3', 
              name: 'Williams Heritage', 
              createdAt: new Date().toISOString(), 
              rootCouple: 'Robert & Emily Williams', 
              memberCount: 12,
              location: 'San Francisco, CA'
            },
            { 
              id: '4', 
              name: 'Garcia Ancestry', 
              createdAt: new Date().toISOString(), 
              rootCouple: 'Carlos & Maria Garcia', 
              memberCount: 15,
              location: 'Miami, FL'
            },
          ];
          setFamilyTrees(sampleTrees);
        }
      } finally {
        setTimeout(() => setIsLoading(false), 800);
      }
    };
    loadTrees();
  }, []);

  // Filter trees based on search term
  const filteredTrees = familyTrees.filter(tree =>
    tree.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    tree.rootCouple.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Animation variants
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: { 
      opacity: 1,
      transition: { 
        staggerChildren: 0.1,
        delayChildren: 0.3
      }
    }
  };

  const cardVariants = {
    hidden: { opacity: 0, y: 50 },
    visible: { 
      opacity: 1, 
      y: 0,
      transition: { duration: 0.7, ease: [0.43, 0.13, 0.23, 0.96] }
    },
    hover: { 
      y: -15, 
      scale: 1.05,
      boxShadow: '0 25px 35px rgba(0, 0, 0, 0.2)',
      transition: { duration: 0.4, ease: 'easeOut' },
    },
    tap: { scale: 0.98 }
  };

  // Scroll animation variants
  const fadeInUpVariants = {
    hidden: { opacity: 0, y: 50 },
    visible: { 
      opacity: 1, 
      y: 0,
      transition: { duration: 0.8, ease: "easeOut" }
    }
  };

  // Handle delete confirmation
  const handleDeleteClick = (e, tree) => {
    e.preventDefault();
    e.stopPropagation();
    setTreeToDelete(tree);
    setShowDeleteConfirm(true);
  };

  // Handle actual deletion
  const handleDeleteConfirm = async () => {
    if (!treeToDelete) return;
    
    try {
      await deleteTree(treeToDelete.id);
      setFamilyTrees(prev => prev.filter(tree => tree.id !== treeToDelete.id));
      
      // Also update localStorage as fallback
      const savedTrees = localStorage.getItem('familyTrees');
      if (savedTrees) {
        const trees = JSON.parse(savedTrees);
        const updatedTrees = trees.filter(tree => tree.id !== treeToDelete.id);
        localStorage.setItem('familyTrees', JSON.stringify(updatedTrees));
      }
    } catch (err) {
      console.error('Failed to delete tree:', err);
      alert('Failed to delete the family tree. Please try again.');
    } finally {
      setShowDeleteConfirm(false);
      setTreeToDelete(null);
    }
  };

  // Generate random colors for tree cards
  const getRandomColor = (id) => {
    const colors = [
      'linear-gradient(135deg, #FF6B6B, #FFE66D)',
      'linear-gradient(135deg, #4158D0, #C850C0)',
      'linear-gradient(135deg, #0093E9, #80D0C7)',
      'linear-gradient(135deg, #8EC5FC, #E0C3FC)',
      'linear-gradient(135deg, #85FFBD, #FFFB7D)',
      'linear-gradient(135deg, #FBAB7E, #F7CE68)',
      'linear-gradient(135deg, #FA8BFF, #2BD2FF)',
      'linear-gradient(135deg, #FF9A8B, #FF6A88)',
    ];
    return colors[parseInt(id, 10) % colors.length];
  };

  return (
    <div className="welcome-page">
      {/* Fixed Background */}
      <div className="fixed-background">
        <div className="bg-overlay"></div>
      </div>
      
      {/* Animated Particles */}
      <div className="particles-container">
        {[...Array(30)].map((_, i) => (
          <div
            key={i}
            className="particle"
            style={{
              left: `${Math.random() * 100}%`,
              top: `${Math.random() * 100}%`,
              animationDuration: `${15 + Math.random() * 20}s`,
              animationDelay: `${Math.random() * 5}s`,
              width: `${5 + Math.random() * 10}px`,
              height: `${5 + Math.random() * 10}px`,
              opacity: 0.1 + Math.random() * 0.3
            }}
          ></div>
        ))}
      </div>

      {/* Fixed Header with Search */}
      <header className={`welcome-header ${scrollY > 100 ? 'scrolled' : ''}`}>
        <div className="welcome-header-content">
          <div className="logo-wrapper">
            <motion.div 
              className="logo-container"
              initial={{ scale: 0, rotate: -10 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ delay: 0.2, type: 'spring', stiffness: 200 }}
              whileHover={{ scale: 1.1, rotate: 5 }}
            >
              <FaTree className="logo-icon" aria-label="Family Tree Logo" />
              <span className="logo-accent"></span>
            </motion.div>
            <motion.div 
              className="logo-text"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.4, duration: 0.6 }}
            >
              <span>Family</span>
              <span className="highlight">Roots</span>
            </motion.div>
          </div>
          <motion.div 
            className="search-container-welcome"
            initial={{ opacity: 0, width: '70%' }}
            animate={{ opacity: 1, width: '100%' }}
            transition={{ delay: 0.5, duration: 0.5 }}
          >
            <FaSearch className="search-icon" aria-hidden="true" />
            <input
              ref={searchInputRef}
              type="text"
              placeholder="Search your family trees..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="search-input"
              aria-label="Search family trees"
            />
          </motion.div>
        </div>
      </header>

      {/* Hero Section */}
      <motion.section 
        className="hero-section"
        ref={heroRef}
        style={{ 
          opacity: heroOpacity,
          scale: heroScale,
          y: heroY
        }}
      >
        <div className="background-elements">
          <div className="gradient-overlay"></div>
          <div className="pattern-overlay"></div>
          
          {/* Animated floating elements */}
          {[...Array(25)].map((_, i) => (
            <motion.div
              key={i}
              className="floating-element"
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.1 + Math.random() * 0.3 }}
              transition={{ duration: 1, delay: i * 0.1 }}
              style={{
                left: `${Math.random() * 100}%`,
                top: `${Math.random() * 100}%`,
                animationDuration: `${10 + Math.random() * 15}s`,
                animationDelay: `${Math.random() * 5}s`,
              }}
            >
              {i % 8 === 0 ? <FaTree /> : 
               i % 8 === 1 ? <FaSeedling /> : 
               i % 8 === 2 ? <FaLeaf /> : 
               i % 8 === 3 ? <FaHeart /> : 
               i % 8 === 4 ? <FaHome /> :
               i % 8 === 5 ? <FaStar /> :
               i % 8 === 6 ? <FaGlobe /> : <FaHistory />}
            </motion.div>
          ))}
        </div>
        
        <div className="hero-content">
          <motion.div
            className="hero-badge"
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.2, duration: 0.6 }}
          >
            Discover Your Heritage
          </motion.div>
          
          <motion.h1
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3, duration: 0.8 }}
          >
            Your Family Story <span className="text-gradient">Comes Alive</span>
          </motion.h1>
          
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5, duration: 0.8 }}
          >
            Create, explore, and share your family's legacy through interactive family trees
          </motion.p>
          
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.7, duration: 0.8 }}
            className="hero-buttons"
          >
            <Link to="/create" className="create-button">
              <span>Start New Tree</span>
              <FaPlus className="btn-icon" />
            </Link>
            <Link to="/explore" className="explore-button">
              <span>Explore Features</span>
              <FaArrowRight className="btn-icon" />
            </Link>
          </motion.div>
          
          <motion.div 
            className="scroll-indicator"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1.2, duration: 0.8 }}
            whileHover={{ scale: 1.1 }}
          >
            <span>Scroll to Explore</span>
            <div className="mouse">
              <div className="wheel"></div>
            </div>
          </motion.div>
        </div>
      </motion.section>

      {/* Content Section */}
      <section className="content-section" ref={contentRef}>
        <motion.div
          className="section-title"
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.3 }}
          variants={fadeInUpVariants}
        >
          <div className="section-badge">Your Collection</div>
          <h2>Your Family Trees</h2>
          <p>Connect generations, preserve stories, and discover your roots</p>
          <div className="title-decoration">
            <span></span>
            <FaTree />
            <span></span>
          </div>
        </motion.div>

        {isLoading ? (
          <motion.div
            className="loading-container"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <div className="loading-animation">
              <div className="spinner-ring"></div>
              <FaTree className="spinner-icon" />
            </div>
            <p>Gathering your family trees...</p>
          </motion.div>
        ) : error ? (
          <motion.div
            className="error-message"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <p>{error}</p>
            <Link to="/create" className="create-tree-btn primary-btn">
              <span>Create New Tree</span>
              <FaPlus aria-hidden="true" />
            </Link>
          </motion.div>
        ) : (
          <motion.div
            className="tree-collection"
            variants={containerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.1 }}
          >
            <AnimatePresence>
              {filteredTrees.length === 0 && searchTerm !== '' ? (
                <motion.div 
                  className="no-results"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                >
                  <p>No family trees matching <strong>"{searchTerm}"</strong></p>
                  <Link to="/create" className="create-tree-btn">
                    <span>Create New Tree</span>
                    <FaPlus aria-hidden="true" />
                  </Link>
                </motion.div>
              ) : (
                <div className="tree-cards-container">
                  {filteredTrees.map((tree, index) => (
                    <motion.div 
                      className="tree-card" 
                      key={tree.id}
                      variants={cardVariants}
                      whileHover="hover"
                      whileTap="tap"
                      layoutId={`tree-${tree.id}`}
                      style={{
                        '--card-gradient': getRandomColor(tree.id)
                      }}
                    >
                      <div className="card-decoration"></div>
                      <div className="tree-card-header">
                        <div className="tree-card-image">
                          <FaTree aria-hidden="true" />
                        </div>
                        <span className="member-count">
                          <FaUsers aria-hidden="true" />
                          {tree.memberCount}
                        </span>
                      </div>
                      <div className="tree-card-content">
                        <h3>{tree.name}</h3>
                        <p className="tree-card-couple">{tree.rootCouple}</p>
                        <div className="tree-card-details">
                          <span className="tree-card-date">
                            <FaCalendarAlt aria-hidden="true" />
                            {new Date(tree.createdAt).toLocaleDateString()}
                          </span>
                          {tree.location && (
                            <span className="tree-card-location">
                              <FaMapMarkerAlt aria-hidden="true" />
                              {tree.location}
                            </span>
                          )}
                        </div>
                        <div className="tree-card-actions">
                          <Link to={`/tree/${tree.id}`} className="view-tree-btn">
                            <span>View Tree</span>
                            <FaArrowRight aria-hidden="true" />
                          </Link>
                          <button 
                            onClick={(e) => handleDeleteClick(e, tree)}
                            aria-label={`Delete ${tree.name}`}
                          >
                            <FaTrashAlt aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                      <div className="card-shine"></div>
                    </motion.div>
                  ))}
                  
                  <motion.div
                    className="tree-card new-tree-card"
                    variants={cardVariants}
                    whileHover="hover"
                    whileTap="tap"
                  >
                    <div className="new-tree-icon">
                      <FaPlus aria-hidden="true" />
                    </div>
                    <h3>Create New Family Tree</h3>
                    <p>Start documenting your family history</p>
                    <Link to="/create" className="create-tree-btn">
                      <span>Get Started</span>
                      <FaPlus className="btn-icon" aria-hidden="true" />
                    </Link>
                  </motion.div>
                </div>
              )}
            </AnimatePresence>
          </motion.div>
        )}
      </section>

      {/* Features Section */}
      <section className="features-section">
        <motion.div
          className="section-title"
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.3 }}
          variants={fadeInUpVariants}
        >
          <div className="section-badge">Powerful Features</div>
          <h2>Discover Your Roots</h2>
          <p>Powerful tools to help you trace your ancestry</p>
          <div className="title-decoration">
            <span></span>
            <FaBookOpen />
            <span></span>
          </div>
        </motion.div>

        <div className="features-grid">
          {[
            { 
              icon: <FaTree />, 
              title: "Interactive Trees", 
              description: "Build beautiful, interactive family trees with intuitive drag-and-drop tools" 
            },
            { 
              icon: <FaGlobe />, 
              title: "Global Ancestry", 
              description: "Trace your family's migration patterns across continents and generations" 
            },
            { 
              icon: <FaHistory />, 
              title: "Historical Context", 
              description: "Place your ancestors in the context of historical events and timelines" 
            },
            { 
              icon: <FaBookOpen />, 
              title: "Story Preservation", 
              description: "Record and preserve family stories, traditions, and memories for future generations" 
            }
          ].map((feature, index) => (
            <motion.div 
              className="feature-card"
              key={index}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.3 }}
              variants={{
                hidden: { opacity: 0, y: 50 },
                visible: { 
                  opacity: 1, 
                  y: 0,
                  transition: { duration: 0.7, delay: index * 0.1 } 
                }
              }}
              whileHover={{ y: -10, transition: { duration: 0.3 } }}
            >
              <div className="feature-icon">{feature.icon}</div>
              <h3>{feature.title}</h3>
              <p>{feature.description}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && treeToDelete && (
        <motion.div 
          className="modal-overlay"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <motion.div 
            className="modal-container delete-confirm-modal"
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: 'spring', damping: 25 }}
          >
            <h3>Delete Family Tree</h3>
            <p>Are you sure you want to delete <strong>{treeToDelete.name}</strong>?</p>
            <p className="warning-text">This action cannot be undone.</p>
            <div className="modal-actions">
              <button 
                className="cancel-btn"
                onClick={() => setShowDeleteConfirm(false)}
              >
                Cancel
              </button>
              <button 
                className="delete-btn"
                onClick={handleDeleteConfirm}
              >
                Delete
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </div>
  );
};

export default Welcome;
