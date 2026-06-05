import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import './createtree.css';
import { createTree } from '../services/api';
import { motion } from 'framer-motion';
import { 
  FaUser, 
  FaArrowLeft, 
  FaUpload, 
  FaCalendarAlt, 
  FaPhoneAlt, 
  FaTint, 
  FaHeart, 
  FaTree, 
  FaCheck,
  FaUserPlus,
  FaLeaf
} from 'react-icons/fa';

const CreateTree = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    treeName: '',
    partner1Name: '',
    partner1Birth: '',
    partner1Age: '',
    partner1Phone: '',
    partner1BloodGroup: '',
    partner1Image: '',
    partner2Name: '',
    partner2Birth: '',
    partner2Age: '',
    partner2Phone: '',
    partner2BloodGroup: '',
    partner2Image: ''
  });
  
  const [errors, setErrors] = useState({});
  const [previewImage1, setPreviewImage1] = useState(null);
  const [previewImage2, setPreviewImage2] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [currentStep, setCurrentStep] = useState(1);
  const [formProgress, setFormProgress] = useState(0);
  const [scrollY, setScrollY] = useState(0);
  
  const formRef = useRef(null);
  const partner1Ref = useRef(null);
  const partner2Ref = useRef(null);

  const bloodGroups = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

  // Handle scroll effects
  useEffect(() => {
    const handleScroll = () => {
      setScrollY(window.scrollY);
    };
    
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Calculate form progress
  useEffect(() => {
    const calculateProgress = () => {
      let filledFields = 0;
      let totalRequiredFields = 3; // treeName, partner1Name, partner2Name
      
      if (formData.treeName) filledFields++;
      if (formData.partner1Name) filledFields++;
      if (formData.partner2Name) filledFields++;
      
      return Math.floor((filledFields / totalRequiredFields) * 100);
    };
    
    setFormProgress(calculateProgress());
  }, [formData]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    
    // Clear error when user starts typing
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: null
      }));
    }
  };

  const handleImageChange = (e, partner) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const imageData = reader.result;
        if (partner === 'partner1') {
          setFormData(prev => ({ ...prev, partner1Image: imageData }));
          setPreviewImage1(imageData);
        } else {
          setFormData(prev => ({ ...prev, partner2Image: imageData }));
          setPreviewImage2(imageData);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const validateForm = () => {
    const newErrors = {};
    if (!formData.treeName.trim()) newErrors.treeName = 'Tree name is required';
    if (!formData.partner1Name.trim()) newErrors.partner1Name = 'First partner name is required';
    if (!formData.partner2Name.trim()) newErrors.partner2Name = 'Second partner name is required';
    
    // Phone validation (simple format check)
    if (formData.partner1Phone && !/^\d{10}$/.test(formData.partner1Phone.replace(/[\s-]/g, ''))) {
      newErrors.partner1Phone = 'Please enter a valid 10-digit phone number';
    }
    if (formData.partner2Phone && !/^\d{10}$/.test(formData.partner2Phone.replace(/[\s-]/g, ''))) {
      newErrors.partner2Phone = 'Please enter a valid 10-digit phone number';
    }
    
    // Age validation
    if (formData.partner1Age && (isNaN(formData.partner1Age) || formData.partner1Age < 0)) {
      newErrors.partner1Age = 'Please enter a valid age';
    }
    if (formData.partner2Age && (isNaN(formData.partner2Age) || formData.partner2Age < 0)) {
      newErrors.partner2Age = 'Please enter a valid age';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleNextStep = () => {
    if (currentStep === 1) {
      if (!formData.treeName.trim()) {
        setErrors({ treeName: 'Tree name is required' });
        return;
      }
      setCurrentStep(2);
      if (partner1Ref.current) {
        partner1Ref.current.scrollIntoView({ behavior: 'smooth' });
      }
    } else if (currentStep === 2) {
      if (!formData.partner1Name.trim()) {
        setErrors({ partner1Name: 'First partner name is required' });
        return;
      }
      setCurrentStep(3);
      if (partner2Ref.current) {
        partner2Ref.current.scrollIntoView({ behavior: 'smooth' });
      }
    }
  };

  const handlePrevStep = () => {
    if (currentStep === 2) {
      setCurrentStep(1);
      if (formRef.current) {
        formRef.current.scrollIntoView({ behavior: 'smooth' });
      }
    } else if (currentStep === 3) {
      setCurrentStep(2);
      if (partner1Ref.current) {
        partner1Ref.current.scrollIntoView({ behavior: 'smooth' });
      }
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) return;
    
    setIsSubmitting(true);
    
    // Create the tree data structure with the root couple
    const newTreeId = Date.now().toString();
    const rootCouple = `${formData.partner1Name} & ${formData.partner2Name}`;
    
    // Create the tree data structure with the root couple
    const treeData = {
      name: formData.partner1Name,
      attributes: {
        birth: formData.partner1Birth,
        age: formData.partner1Age,
        phone: formData.partner1Phone,
        bloodGroup: formData.partner1BloodGroup,
        role: 'Partner',
        gender: 'male' // Default gender for partner1
      },
      image: formData.partner1Image,
      spouses: [{
        name: formData.partner2Name,
        attributes: {
          birth: formData.partner2Birth,
          age: formData.partner2Age,
          phone: formData.partner2Phone,
          bloodGroup: formData.partner2BloodGroup,
          role: 'Partner',
          gender: 'female' // Default gender for partner2
        },
        image: formData.partner2Image
      }],
      children: []
    };
    
    // Create the tree metadata
    const newTree = {
      id: newTreeId,
      name: formData.treeName,
      createdAt: new Date().toISOString(),
      rootCouple: rootCouple,
      memberCount: 2,
      treeData: treeData
    };
    
    try {
      // Save to API instead of localStorage
      await createTree(newTree);
      
      // Also save to localStorage as fallback
      const savedTrees = localStorage.getItem('familyTrees');
      let trees = [];
      
      if (savedTrees) {
        trees = JSON.parse(savedTrees);
      }
      
      trees.push(newTree);
      localStorage.setItem('familyTrees', JSON.stringify(trees));
      
      // Navigate to the new tree
      navigate(`/tree/${newTreeId}`);
    } catch (error) {
      console.error('Error creating tree:', error);
      alert('Failed to create tree. Please try again.');
      setIsSubmitting(false);
    }
  };

  // Animation variants
  const fadeInUp = {
    hidden: { opacity: 0, y: 30 },
    visible: { 
      opacity: 1, 
      y: 0,
      transition: { duration: 0.6, ease: "easeOut" }
    }
  };

  const staggerContainer = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
        delayChildren: 0.2
      }
    }
  };

  const floatingLeaves = Array(15).fill().map((_, i) => ({
    id: i,
    x: Math.random() * 100,
    y: Math.random() * 100,
    size: 10 + Math.random() * 20,
    duration: 15 + Math.random() * 20,
    delay: Math.random() * 5
  }));

  return (
    <div className="create-tree-page">
      {/* Fixed Background */}
      <div className="fixed-background">
        <div className="bg-overlay"></div>
      </div>
      
      {/* Floating Leaves Animation */}
      <div className="floating-leaves-container">
        {floatingLeaves.map(leaf => (
          <div 
            key={leaf.id}
            className="floating-leaf"
            style={{
              left: `${leaf.x}%`,
              top: `${leaf.y}%`,
              fontSize: `${leaf.size}px`,
              animationDuration: `${leaf.duration}s`,
              animationDelay: `${leaf.delay}s`
            }}
          >
            <FaLeaf />
          </div>
        ))}
      </div>
      
      {/* Back Button */}
      <motion.button 
        className="back-button"
        onClick={() => navigate('/')}
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: 0.2 }}
        whileHover={{ x: -5 }}
      >
        <FaArrowLeft />
        <span>Back to Home</span>
      </motion.button>
      
      {/* Progress Bar */}
      <div className="progress-container">
        <div className="progress-bar" style={{ width: `${formProgress}%` }}></div>
        <div className="progress-steps">
          <div className={`progress-step ${currentStep >= 1 ? 'active' : ''}`}>
            <div className="step-icon">
              <FaTree />
            </div>
            <span>Name</span>
          </div>
          <div className={`progress-step ${currentStep >= 2 ? 'active' : ''}`}>
            <div className="step-icon">
              <FaUser />
            </div>
            <span>Partner 1</span>
          </div>
          <div className={`progress-step ${currentStep >= 3 ? 'active' : ''}`}>
            <div className="step-icon">
              <FaUserPlus />
            </div>
            <span>Partner 2</span>
          </div>
          <div className={`progress-step ${formProgress === 100 ? 'active' : ''}`}>
            <div className="step-icon">
              <FaCheck />
            </div>
            <span>Complete</span>
          </div>
        </div>
      </div>
      
      <div className="create-tree-container">
        <motion.div 
          className="create-tree-header"
          initial={{ opacity: 0, y: -30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <h1>Create New Family Tree</h1>
          <p>Start your family legacy by creating a beautiful family tree</p>
          <div className="header-decoration">
            <span></span>
            <FaHeart className="heart-icon" />
            <span></span>
          </div>
        </motion.div>
        
        <motion.form 
          className="create-tree-form"
          ref={formRef}
          onSubmit={handleSubmit}
          initial="hidden"
          animate="visible"
          variants={staggerContainer}
        >
          {/* Step 1: Tree Name */}
          <motion.div 
            className={`form-step ${currentStep === 1 ? 'active' : ''}`}
            variants={fadeInUp}
          >
            <div className="form-step-header">
              <div className="step-number">1</div>
              <h2>Name Your Family Tree</h2>
            </div>
            
            <div className="form-group">
              <label-1 htmlFor="treeName">
                <FaTree className="input-icon" />
                Family Tree Name
              </label-1>
              <input
                type="text"
                id="treeName"
                name="treeName"
                value={formData.treeName}
                onChange={handleChange}
                placeholder="e.g., Smith Family Tree"
                className={errors.treeName ? 'error' : ''}
                disabled={isSubmitting}
              />
              {errors.treeName && (
                <motion.span 
                  className="error-message"
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3 }}
                >
                  {errors.treeName}
                </motion.span>
              )}
            </div>
            
            <motion.button 
              type="button" 
              className="next-button"
              onClick={handleNextStep}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              Continue to Partner Details
            </motion.button>
          </motion.div>
          
          {/* Step 2: Partner 1 */}
          <motion.div 
            className={`form-step ${currentStep === 2 ? 'active' : ''}`}
            variants={fadeInUp}
            ref={partner1Ref}
          >
            <div className="form-step-header">
              <div className="step-number">2</div>
              <h2>First Partner Details</h2>
            </div>
            
            <div className="partner-card">
              <div className="partner-image-section">
                <div className="image-upload-container">
                  {previewImage1 ? (
                    <div className="image-preview-wrapper">
                      <img src={previewImage1 || "/placeholder.svg"} alt="Partner 1" className="image-preview" />
                    </div>
                  ) : (
                    <div className="image-placeholder">
                      <FaUser />
                    </div>
                  )}
                  <input 
                    type="file" 
                    id="partner1Image" 
                    accept="image/*" 
                    onChange={(e) => handleImageChange(e, 'partner1')} 
                    className="image-input"
                  />
                  <label htmlFor="partner1Image" className="upload-btn">
                    <FaUpload />
                    <span>{previewImage1 ? 'Change Photo' : 'Upload Photo'}</span>
                  </label>
                </div>
              </div>
              
              <div className="partner-details">
                <div className="form-group">
                  <label htmlFor="partner1Name">
                    <FaUser className="input-icon" />
                    Full Name
                  </label>
                  <input
                    type="text"
                    id="partner1Name"
                    name="partner1Name"
                    value={formData.partner1Name}
                    onChange={handleChange}
                    placeholder="Enter full name"
                    className={errors.partner1Name ? 'error' : ''}
                  />
                  {errors.partner1Name && (
                    <motion.span 
                      className="error-message"
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                    >
                      {errors.partner1Name}
                    </motion.span>
                  )}
                </div>
                
                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="partner1Birth">
                      <FaCalendarAlt className="input-icon" />
                      Date of Birth
                    </label>
                    <input
                      type="date"
                      id="partner1Birth"
                      name="partner1Birth"
                      value={formData.partner1Birth}
                      onChange={handleChange}
                    />
                  </div>
                  
                  <div className="form-group">
                    <label htmlFor="partner1Age">
                      <span className="input-icon">Age</span>
                    </label>
                    <input
                      type="number"
                      id="partner1Age"
                      name="partner1Age"
                      value={formData.partner1Age}
                      onChange={handleChange}
                      placeholder="e.g., 45"
                      className={errors.partner1Age ? 'error' : ''}
                    />
                    {errors.partner1Age && (
                      <motion.span 
                        className="error-message"
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                      >
                        {errors.partner1Age}
                      </motion.span>
                    )}
                  </div>
                </div>
                
                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="partner1Phone">
                      <FaPhoneAlt className="input-icon" />
                      Phone Number
                    </label>
                    <input
                      type="tel"
                      id="partner1Phone"
                      name="partner1Phone"
                      value={formData.partner1Phone}
                      onChange={handleChange}
                      placeholder="e.g., 5551234567"
                      className={errors.partner1Phone ? 'error' : ''}
                    />
                    {errors.partner1Phone && (
                      <motion.span 
                        className="error-message"
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                      >
                        {errors.partner1Phone}
                      </motion.span>
                    )}
                  </div>
                  
                  <div className="form-group">
                    <label htmlFor="partner1BloodGroup">
                      <FaTint className="input-icon" />
                      Blood Group
                    </label>
                    <select
                      id="partner1BloodGroup"
                      name="partner1BloodGroup"
                      value={formData.partner1BloodGroup}
                      onChange={handleChange}
                    >
                      <option value="">Select Blood Group</option>
                      {bloodGroups.map(group => (
                        <option key={`p1-${group}`} value={group}>{group}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            </div>
            
            <div className="step-buttons">
              <motion.button 
                type="button" 
                className="prev-button"
                onClick={handlePrevStep}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                Back
              </motion.button>
              <motion.button 
                type="button" 
                className="next-button"
                onClick={handleNextStep}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                Continue
              </motion.button>
            </div>
          </motion.div>
          
          {/* Step 3: Partner 2 */}
          <motion.div 
            className={`form-step ${currentStep === 3 ? 'active' : ''}`}
            variants={fadeInUp}
            ref={partner2Ref}
          >
            <div className="form-step-header">
              <div className="step-number">3</div>
              <h2>Second Partner Details</h2>
            </div>
            
            <div className="partner-card">
              <div className="partner-image-section">
                <div className="image-upload-container">
                  {previewImage2 ? (
                    <div className="image-preview-wrapper">
                      <img src={previewImage2 || "/placeholder.svg"} alt="Partner 2" className="image-preview" />
                    </div>
                  ) : (
                    <div className="image-placeholder">
                      <FaUser />
                    </div>
                  )}
                  <input 
                    type="file" 
                    id="partner2Image" 
                    accept="image/*" 
                    onChange={(e) => handleImageChange(e, 'partner2')} 
                    className="image-input"
                  />
                  <label htmlFor="partner2Image" className="upload-btn">
                    <FaUpload />
                    <span>{previewImage2 ? 'Change Photo' : 'Upload Photo'}</span>
                  </label>
                </div>
              </div>
              
              <div className="partner-details">
                <div className="form-group">
                  <label htmlFor="partner2Name">
                    <FaUser className="input-icon" />
                    Full Name
                  </label>
                  <input
                    type="text"
                    id="partner2Name"
                    name="partner2Name"
                    value={formData.partner2Name}
                    onChange={handleChange}
                    placeholder="Enter full name"
                    className={errors.partner2Name ? 'error' : ''}
                  />
                  {errors.partner2Name && (
                    <motion.span 
                      className="error-message"
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                    >
                      {errors.partner2Name}
                    </motion.span>
                  )}
                </div>
                
                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="partner2Birth">
                      <FaCalendarAlt className="input-icon" />
                      Date of Birth
                    </label>
                    <input
                      type="date"
                      id="partner2Birth"
                      name="partner2Birth"
                      value={formData.partner2Birth}
                      onChange={handleChange}
                    />
                  </div>
                  
                  <div className="form-group">
                    <label htmlFor="partner2Age">
                      <span className="input-icon">Age</span>
                    </label>
                    <input
                      type="number"
                      id="partner2Age"
                      name="partner2Age"
                      value={formData.partner2Age}
                      onChange={handleChange}
                      placeholder="e.g., 42"
                      className={errors.partner2Age ? 'error' : ''}
                    />
                    {errors.partner2Age && (
                      <motion.span 
                        className="error-message"
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                      >
                        {errors.partner2Age}
                      </motion.span>
                    )}
                  </div>
                </div>
                
                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="partner2Phone">
                      <FaPhoneAlt className="input-icon" />
                      Phone Number
                    </label>
                    <input
                      type="tel"
                      id="partner2Phone"
                      name="partner2Phone"
                      value={formData.partner2Phone}
                      onChange={handleChange}
                      placeholder="e.g., 5551234567"
                      className={errors.partner2Phone ? 'error' : ''}
                    />
                    {errors.partner2Phone && (
                      <motion.span 
                        className="error-message"
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                      >
                        {errors.partner2Phone}
                      </motion.span>
                    )}
                  </div>
                  
                  <div className="form-group">
                    <label htmlFor="partner2BloodGroup">
                      <FaTint className="input-icon" />
                      Blood Group
                    </label>
                    <select
                      id="partner2BloodGroup"
                      name="partner2BloodGroup"
                      value={formData.partner2BloodGroup}
                      onChange={handleChange}
                    >
                      <option value="">Select Blood Group</option>
                      {bloodGroups.map(group => (
                        <option key={`p2-${group}`} value={group}>{group}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            </div>
            
            <div className="step-buttons">
              <motion.button 
                type="button" 
                className="prev-button"
                onClick={handlePrevStep}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                Back
              </motion.button>
              <motion.button 
                type="submit" 
                className="submit-button"
                disabled={isSubmitting}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                {isSubmitting ? (
                  <div className="loading-spinner">
                    <div className="spinner"></div>
                    <span>Creating...</span>
                  </div>
                ) : (
                  <>
                    <span>Create Family Tree</span>
                    <FaTree className="btn-icon" />
                  </>
                )}
              </motion.button>
            </div>
          </motion.div>
        </motion.form>
      </div>
    </div>
  );
};

export default CreateTree;
