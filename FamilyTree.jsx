"use client"

import { useState, useCallback, useEffect, useRef } from "react"
import Tree from "react-d3-tree"
import "./FamilyTree.css"
import { motion, AnimatePresence } from "framer-motion"

const FamilyTree = () => {
  const [translate, setTranslate] = useState({ x: 0, y: 0 })
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 })
  const [zoomLevel, setZoomLevel] = useState(1)
  const [selectedNode, setSelectedNode] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [expandedNodes, setExpandedNodes] = useState({})
  const [treeOrientation, setTreeOrientation] = useState("vertical")
  const [hoveredNode, setHoveredNode] = useState(null)
  const [isDragging, setIsDragging] = useState(false)
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 })
  const [showNodeDetails, setShowNodeDetails] = useState(false)
  const [detailsPosition, setDetailsPosition] = useState({ x: 0, y: 0 })
  const [activeTheme, setActiveTheme] = useState("cosmic") // cosmic, neon, elegant
  const [showThemeSelector, setShowThemeSelector] = useState(false)

  // Tree container reference and animation frame reference
  const treeContainerRef = useRef(null)
  const treeWrapperRef = useRef(null)
  const detailsRef = useRef(null)

  // Initialize tree container
  const measureTreeContainer = useCallback((containerElem) => {
    if (containerElem !== null) {
      treeContainerRef.current = containerElem
      const { width, height } = containerElem.getBoundingClientRect()
      setDimensions({ width, height })
      setTranslate({ x: width / 2, y: height / 6 })
    }
  }, [])

  // Load animation effect
  useEffect(() => {
    // Simulate loading delay for animation
    const timer = setTimeout(() => {
      setIsLoading(false)
    }, 1500)

    return () => clearTimeout(timer)
  }, [])

  // Handle window resize
  useEffect(() => {
    const handleResize = () => {
      if (treeContainerRef.current) {
        const { width, height } = treeContainerRef.current.getBoundingClientRect()
        setDimensions({ width, height })
        setTranslate({ x: width / 2, y: height / 6 })
      }
    }

    window.addEventListener("resize", handleResize)
    return () => window.removeEventListener("resize", handleResize)
  }, [])

  // Close details panel when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        detailsRef.current &&
        !detailsRef.current.contains(event.target) &&
        !event.target.closest(".tree-node-container")
      ) {
        setShowNodeDetails(false)
      }
    }

    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [])

  // Handle zoom controls
  const handleZoomIn = () => {
    setZoomLevel((prevZoom) => Math.min(prevZoom + 0.2, 2.5))
  }

  const handleZoomOut = () => {
    setZoomLevel((prevZoom) => Math.max(prevZoom - 0.2, 0.5))
  }

  const handleZoomReset = () => {
    setZoomLevel(1)
    if (treeContainerRef.current) {
      const { width, height } = treeContainerRef.current.getBoundingClientRect()
      setTranslate({ x: width / 2, y: height / 6 })
    }
  }

  // Toggle orientation
  const toggleOrientation = () => {
    setTreeOrientation((prev) => (prev === "vertical" ? "horizontal" : "vertical"))
  }

  // Handle node click
  const handleNodeClick = (nodeDatum, evt) => {
    setSelectedNode(nodeDatum)

    // Calculate position for details panel
    if (evt && evt.target) {
      const nodeElement = evt.target.closest(".node-container")
      if (nodeElement) {
        const rect = nodeElement.getBoundingClientRect()
        const containerRect = treeContainerRef.current.getBoundingClientRect()

        // Position the details panel to the right of the node
        setDetailsPosition({
          x: rect.right - containerRect.left + 20,
          y: rect.top - containerRect.top,
        })

        // Add animation effect on node click
        nodeElement.classList.add("node-pulse")
        setTimeout(() => {
          nodeElement.classList.remove("node-pulse")
        }, 500)
      }
    }

    setShowNodeDetails(true)

    // Toggle expanded state
    setExpandedNodes((prev) => ({
      ...prev,
      [nodeDatum.name]: !prev[nodeDatum.name],
    }))
  }

  // Handle node hover
  const handleNodeMouseOver = (nodeDatum) => {
    setHoveredNode(nodeDatum)
  }

  const handleNodeMouseOut = () => {
    setHoveredNode(null)
  }

  // Handle drag start
  const handleDragStart = (e) => {
    if (
      e.target.closest(".tree-node-details-panel") ||
      e.target.closest(".tree-theme-selector") ||
      e.target.closest(".tree-zoom-controls") ||
      e.target.closest(".tree-nav-controls")
    ) {
      return
    }

    setIsDragging(true)
    setDragStart({
      x: e.clientX,
      y: e.clientY,
    })
  }

  // Handle drag move
  const handleDragMove = (e) => {
    if (!isDragging) return

    const dx = e.clientX - dragStart.x
    const dy = e.clientY - dragStart.y

    // Update translate position
    setTranslate((prev) => ({
      x: prev.x + dx / zoomLevel,
      y: prev.y + dy / zoomLevel,
    }))

    // Update drag start position
    setDragStart({
      x: e.clientX,
      y: e.clientY,
    })
  }

  // Handle drag end
  const handleDragEnd = () => {
    setIsDragging(false)
  }

  // Generate placeholder image URL based on gender
  const getPlaceholderImage = (gender) => {
    return gender === "female"
      ? "https://via.placeholder.com/150/FF69B4/FFFFFF?text=F"
      : "https://via.placeholder.com/150/4169E1/FFFFFF?text=M"
  }

  // Custom node renderer
  const renderFamilyNode = ({ nodeDatum, toggleNode }) => {
    const isExpanded = expandedNodes[nodeDatum.name]
    const gender = nodeDatum.attributes?.gender || "male"
    const nodeClass = `tree-node-container ${gender}-node ${isExpanded ? "expanded" : ""} theme-${activeTheme}`
    const photoUrl = nodeDatum.attributes?.photo || getPlaceholderImage(gender)
    const isHovered = hoveredNode?.name === nodeDatum.name
    const isSelected = selectedNode?.name === nodeDatum.name

    return (
      <g
        className={nodeClass}
        onClick={(evt) => handleNodeClick(nodeDatum, evt)}
        onMouseOver={() => handleNodeMouseOver(nodeDatum)}
        onMouseOut={handleNodeMouseOut}
      >
        {/* Glow effect for hover and selection */}
        <circle className={`tree-node-glow ${gender}-glow ${isHovered || isSelected ? "active" : ""}`} r={45} />

        {/* Main Circle */}
        <circle
          className={`tree-node-circle ${gender}-circle ${isHovered ? "hovered" : ""} ${isSelected ? "selected" : ""}`}
          r={35}
        />

        {/* Image */}
        <image
          href={photoUrl}
          className={`tree-node-image ${isHovered ? "hovered" : ""} ${isSelected ? "selected" : ""}`}
          x="-25"
          y="-25"
          width="50"
          height="50"
          clipPath="url(#circleClip)"
        />

        {/* Name with background for better visibility */}
        <g className="tree-name-container">
          <rect
            x="-70"
            y="40"
            width="140"
            height="25"
            rx="12"
            className={`tree-name-background ${isHovered ? "hovered" : ""} ${isSelected ? "selected" : ""}`}
          />
          <text
            className={`tree-node-name ${isHovered ? "hovered" : ""} ${isSelected ? "selected" : ""}`}
            y="55"
            textAnchor="middle"
          >
            {nodeDatum.name}
          </text>
        </g>

        {/* Gender icon */}
        <text
          className={`tree-gender-icon ${isHovered ? "hovered" : ""} ${isSelected ? "selected" : ""}`}
          y="5"
          textAnchor="middle"
        >
          {gender === "female" ? "♀" : "♂"}
        </text>

        {/* Expand/Collapse button if has children */}
        {nodeDatum.children && nodeDatum.children.length > 0 && (
          <g
            className="tree-toggle-btn"
            onClick={(e) => {
              e.stopPropagation()
              toggleNode()
            }}
          >
            <circle r="15" cx="50" cy="0" className={`tree-toggle-circle ${isExpanded ? "expanded" : ""}`} />
            <text x="50" y="5" textAnchor="middle" className="tree-toggle-text">
              {isExpanded ? "-" : "+"}
            </text>
          </g>
        )}

        {/* Decorative elements */}
        <g className="tree-node-decorations">
          {/* Decorative circles */}
          {Array.from({ length: 3 }).map((_, i) => (
            <circle
              key={i}
              className={`tree-decoration-circle tree-decoration-${i + 1} ${gender}-decoration`}
              r={55 + i * 8}
              opacity={0.1 - i * 0.02}
            />
          ))}
        </g>
      </g>
    )
  }

  // Custom path painter with improved connections that don't break
  const customPathFunc = (linkDatum, orientation) => {
    const { source, target } = linkDatum
    const sourceX = source.x
    const sourceY = source.y
    const targetX = target.x
    const targetY = target.y

    // Calculate the path based on orientation
    if (orientation === "vertical") {
      // For vertical orientation
      const midY = (sourceY + targetY) / 2

      // Create a smooth path with no breaks
      return `
        M ${sourceX},${sourceY}
        C ${sourceX},${sourceY + 50} ${sourceX},${midY - 50} ${sourceX},${midY}
        L ${targetX},${midY}
        C ${targetX},${midY + 50} ${targetX},${targetY - 50} ${targetX},${targetY}
      `
    } else {
      // For horizontal orientation
      const midX = (sourceX + targetX) / 2

      // Create a smooth path with no breaks
      return `
        M ${sourceX},${sourceY}
        C ${sourceX + 50},${sourceY} ${midX - 50},${sourceY} ${midX},${sourceY}
        L ${midX},${targetY}
        C ${midX + 50},${targetY} ${targetX - 50},${targetY} ${targetX},${targetY}
      `
    }
  }

  // Handle centering tree
  const handleCenterTree = () => {
    if (treeContainerRef.current) {
      const { width, height } = treeContainerRef.current.getBoundingClientRect()
      setTranslate({ x: width / 2, y: height / 6 })
      setZoomLevel(1)
    }
  }

  // Handle expand all nodes
  const handleExpandAll = () => {
    // Create a function to recursively find all node names
    const getAllNodeNames = (node, names = {}) => {
      if (!node) return names

      names[node.name] = true

      if (node.children) {
        node.children.forEach((child) => {
          getAllNodeNames(child, names)
        })
      }

      return names
    }

    // Get all node names and set them as expanded
    const allNodes = getAllNodeNames(familyTreeData)
    console.log(allNodes)
    setExpandedNodes(allNodes)
  }

  // Handle collapse all nodes
  const handleCollapseAll = () => {
    setExpandedNodes({})
  }

  // Handle theme change
  const changeTheme = (theme) => {
    setActiveTheme(theme)
    setShowThemeSelector(false)
  }

  // Floating elements for background animation
  const floatingElements = Array(20)
    .fill()
    .map((_, i) => ({
      id: i,
      x: Math.random() * 100,
      y: Math.random() * 100,
      size: 10 + Math.random() * 20,
      duration: 15 + Math.random() * 20,
      delay: Math.random() * 5,
      type: i % 5,
    }))

  return (
    <div className={`tree-family-tree-page theme-${activeTheme}`}>
      {/* Animated Background */}
      <div className="tree-animated-background">
        <div className="tree-bg-overlay"></div>

        {/* Floating Elements */}
        <div className="tree-floating-elements-container">
          {floatingElements.map((element) => (
            <div
              key={element.id}
              className={`tree-floating-element tree-floating-type-${element.type}`}
              style={{
                left: `${element.x}%`,
                top: `${element.y}%`,
                animationDuration: `${element.duration}s`,
                animationDelay: `${element.delay}s`,
                fontSize: `${element.size}px`,
              }}
            >
              {element.type === 0
                ? "♥"
                : element.type === 1
                  ? "♦"
                  : element.type === 2
                    ? "♣"
                    : element.type === 3
                      ? "♠"
                      : "●"}
            </div>
          ))}
        </div>
      </div>

      <div
        className="tree-family-tree-container"
        ref={measureTreeContainer}
        onMouseDown={handleDragStart}
        onMouseMove={handleDragMove}
        onMouseUp={handleDragEnd}
        onMouseLeave={handleDragEnd}
      >
        {isLoading ? (
          <div className="tree-loading">
            <div className="tree-loading-spinner-container">
              <div className="tree-loading-spinner-outer"></div>
              <div className="tree-loading-spinner-middle"></div>
              <div className="tree-loading-spinner-inner"></div>
            </div>
            <h2 className="tree-loading-title">Building Your Family Legacy</h2>
            <p className="tree-loading-subtitle">Connecting generations through time...</p>
            <div className="tree-loading-progress-container">
              <div className="tree-loading-progress-bar">
                <div className="tree-loading-progress"></div>
              </div>
            </div>
          </div>
        ) : (
          <>
            <div className="tree-wrapper" ref={treeWrapperRef} style={{ transform: `scale(${zoomLevel})` }}>
              {dimensions.width > 0 && (
                <Tree
                  data={familyTreeData}
                  translate={translate}
                  orientation={treeOrientation}
                  renderCustomNodeElement={renderFamilyNode}
                  separation={{ siblings: 2.5, nonSiblings: 3 }}
                  pathFunc={(linkData) => customPathFunc(linkData, treeOrientation)}
                  transitionDuration={800}
                  nodeSize={{ x: 180, y: 200 }}
                  collapsible={true}
                  initialDepth={3}
                  pathClassFunc={() => `tree-custom-path theme-${activeTheme}`}
                  onNodeClick={(nodeDatum, evt) => handleNodeClick(nodeDatum, evt)}
                />
              )}
            </div>

            {/* Theme Selector Button */}
            <button
              className="tree-theme-toggle-btn"
              onClick={() => setShowThemeSelector(!showThemeSelector)}
              title="Change Theme"
            >
              <span className="tree-theme-icon">🎨</span>
            </button>

            {/* Theme Selector Panel */}
            <AnimatePresence>
              {showThemeSelector && (
                <motion.div
                  className="tree-theme-selector"
                  initial={{ opacity: 0, y: -20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  transition={{ duration: 0.3 }}
                >
                  <h3>Select Theme</h3>
                  <div className="tree-theme-options">
                    <button
                      className={`tree-theme-option cosmic ${activeTheme === "cosmic" ? "active" : ""}`}
                      onClick={() => changeTheme("cosmic")}
                    >
                      <span className="tree-theme-preview"></span>
                      <span>Cosmic</span>
                    </button>
                    <button
                      className={`tree-theme-option neon ${activeTheme === "neon" ? "active" : ""}`}
                      onClick={() => changeTheme("neon")}
                    >
                      <span className="tree-theme-preview"></span>
                      <span>Neon</span>
                    </button>
                    <button
                      className={`tree-theme-option elegant ${activeTheme === "elegant" ? "active" : ""}`}
                      onClick={() => changeTheme("elegant")}
                    >
                      <span className="tree-theme-preview"></span>
                      <span>Elegant</span>
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Legend */}
            <div className="tree-family-tree-legend">
              <h3>Family Tree</h3>
              <div className="tree-legend-items">
                <div className="tree-legend-item">
                  <div className={`tree-legend-icon male-icon theme-${activeTheme}`}>♂</div>
                  <span>Male</span>
                </div>
                <div className="tree-legend-item">
                  <div className={`tree-legend-icon female-icon theme-${activeTheme}`}>♀</div>
                  <span>Female</span>
                </div>
              </div>
              <div className="tree-legend-tip">
                <div className="tree-legend-tip-icon">i</div>
                <span>Click on a person to see details</span>
              </div>
            </div>

            {/* Node Details Panel */}
            <AnimatePresence>
              {showNodeDetails && selectedNode && (
                <motion.div
                  className={`tree-node-details-panel theme-${activeTheme}`}
                  ref={detailsRef}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  transition={{ duration: 0.3, type: "spring" }}
                  style={{
                    left: `${Math.min(detailsPosition.x, dimensions.width - 320)}px`,
                    top: `${Math.min(detailsPosition.y, dimensions.height - 400)}px`,
                  }}
                >
                  <div className="tree-details-header">
                    <h3>{selectedNode.name}</h3>
                    <button className="tree-close-details-btn" onClick={() => setShowNodeDetails(false)}>
                      ×
                    </button>
                  </div>

                  <div className="tree-details-content">
                    <div className="tree-details-image-container">
                      <img
                        src={
                          selectedNode.attributes?.photo ||
                          getPlaceholderImage(selectedNode.attributes?.gender || "male")
                        }
                        alt={selectedNode.name}
                        className="tree-details-image"
                      />
                      <div className={`tree-details-gender-badge ${selectedNode.attributes?.gender || "male"}-badge`}>
                        {selectedNode.attributes?.gender === "female" ? "♀" : "♂"}
                      </div>
                    </div>

                    <div className="tree-details-info">
                      {Object.entries(selectedNode.attributes || {})
                        .filter(([key]) => !["photo", "gender"].includes(key))
                        .map(([key, value]) => (
                          <div key={key} className="tree-details-row">
                            <div className="tree-details-label">{key.charAt(0).toUpperCase() + key.slice(1)}</div>
                            <div className="tree-details-value">{value}</div>
                          </div>
                        ))}
                    </div>

                    {selectedNode.spouse && (
                      <div className="tree-spouse-section">
                        <div className="tree-spouse-header">
                          <h4>Spouse</h4>
                          <div className="tree-spouse-connector">❤</div>
                        </div>

                        <div className="tree-spouse-details">
                          <div className="tree-spouse-image-container">
                            <img
                              src={
                                selectedNode.spouse.attributes?.photo ||
                                getPlaceholderImage(selectedNode.spouse.attributes?.gender || "female")
                              }
                              alt={selectedNode.spouse.name}
                              className="tree-spouse-image"
                            />
                            <div
                              className={`tree-details-gender-badge ${selectedNode.spouse.attributes?.gender || "female"}-badge`}
                            >
                              {selectedNode.spouse.attributes?.gender === "female" ? "♀" : "♂"}
                            </div>
                          </div>

                          <div className="tree-spouse-info">
                            <div className="tree-details-row">
                              <div className="tree-details-label">Name</div>
                              <div className="tree-details-value">{selectedNode.spouse.name}</div>
                            </div>

                            {selectedNode.spouse.attributes &&
                              Object.entries(selectedNode.spouse.attributes)
                                .filter(([key]) => !["photo", "gender"].includes(key))
                                .map(([key, value]) => (
                                  <div key={`spouse-${key}`} className="tree-details-row">
                                    <div className="tree-details-label">{key.charAt(0).toUpperCase() + key.slice(1)}</div>
                                    <div className="tree-details-value">{value}</div>
                                  </div>
                                ))}                              
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                    
                    {selectedNode.children && selectedNode.children.length > 0 && (
                      <div className="tree-children-section">
                        <h4>Children</h4>
                        <div className="tree-children-list">
                          {selectedNode.children.map((child, index) => (
                            <div key={index} className="tree-child-item">
                              <div className={`tree-child-gender-icon ${child.attributes?.gender || "male"}-icon`}>
                                {child.attributes?.gender === "female" ? "♀" : "♂"}
                              </div>
                              <span className="tree-child-name">{child.name}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Zoom controls */}
            <div className="zoom-controls">
              <button className="zoom-btn zoom-in" onClick={handleZoomIn} title="Zoom In">
                +
              </button>
              <button className="zoom-btn zoom-reset" onClick={handleZoomReset} title="Reset Zoom">
                ⟳
              </button>
              <button className="zoom-btn zoom-out" onClick={handleZoomOut} title="Zoom Out">
                -
              </button>
            </div>

            {/* Tree navigation controls */}
            <div className="tree-nav-controls">
              <button className="tree-nav-btn center-btn" onClick={handleCenterTree}>
                <span className="btn-icon">⌖</span>
                <span className="btn-text">Center</span>
              </button>
              <button className="tree-nav-btn orientation-btn" onClick={toggleOrientation}>
                <span className="btn-icon">{treeOrientation === "vertical" ? "⇔" : "⇕"}</span>
                <span className="btn-text">{treeOrientation === "vertical" ? "Horizontal" : "Vertical"}</span>
              </button>
              <button className="tree-nav-btn expand-btn" onClick={handleExpandAll}>
                <span className="btn-icon">⊞</span>
                <span className="btn-text">Expand All</span>
              </button>
              <button className="tree-nav-btn collapse-btn" onClick={handleCollapseAll}>
                <span className="btn-icon">⊟</span>
                <span className="btn-text">Collapse All</span>
              </button>
            </div>
          </>
        )}

        {/* SVG definitions for clipping paths */}
        <svg width="0" height="0" style={{ position: "absolute" }}>
          <defs>
            <clipPath id="circleClip">
              <circle cx="25" cy="25" r="25" />
            </clipPath>
            <linearGradient id="pathGradient" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="var(--path-start-color)" />
              <stop offset="100%" stopColor="var(--path-end-color)" />
            </linearGradient>
          </defs>
        </svg>
      </div>
    </div>
  )
}

export default FamilyTree

// Sample family tree data
const familyTreeData = {
  name: "John Smith",
  attributes: {
    gender: "male",
    birth: "1950-05-15",
    occupation: "Engineer",
    location: "New York",
    education: "MIT",
    hobbies: "Fishing, Reading",
    email: "john.smith@example.com",
    phone: "+1 (555) 123-4567",
  },
  children: [
    {
      name: "Michael Smith",
      attributes: {
        gender: "male",
        birth: "1975-03-22",
        occupation: "Doctor",
        location: "Boston",
        education: "Harvard Medical School",
        hobbies: "Golf, Photography",
        email: "michael.smith@example.com",
        phone: "+1 (555) 234-5678",
      },
      children: [
        {
          name: "Emma Smith",
          attributes: {
            gender: "female",
            birth: "2005-07-10",
            occupation: "Student",
            location: "Boston",
            education: "High School",
            hobbies: "Painting, Swimming",
            email: "emma.smith@example.com",
          },
        },
        {
          name: "Noah Smith",
          attributes: {
            gender: "male",
            birth: "2008-11-28",
            occupation: "Student",
            location: "Boston",
            education: "Middle School",
            hobbies: "Soccer, Video Games",
            email: "noah.smith@example.com",
          },
        },
      ],
    },
    {
      name: "Sarah Johnson",
      attributes: {
        gender: "female",
        birth: "1978-09-12",
        occupation: "Lawyer",
        location: "Chicago",
        education: "Yale Law School",
        hobbies: "Tennis, Cooking",
        email: "sarah.johnson@example.com",
        phone: "+1 (555) 345-6789",
      },
      spouse: {
        name: "Robert Johnson",
        attributes: {
          gender: "male",
          birth: "1976-04-05",
          occupation: "Architect",
          location: "Chicago",
          education: "University of Chicago",
          hobbies: "Chess, Hiking",
          email: "robert.johnson@example.com",
          phone: "+1 (555) 456-7890",
        },
      },
      children: [
        {
          name: "Olivia Johnson",
          attributes: {
            gender: "female",
            birth: "2010-02-15",
            occupation: "Student",
            location: "Chicago",
            education: "Elementary School",
            hobbies: "Ballet, Piano",
            email: "olivia.johnson@example.com",
          },
        },
        {
          name: "William Johnson",
          attributes: {
            gender: "male",
            birth: "2012-06-30",
            occupation: "Student",
            location: "Chicago",
            education: "Elementary School",
            hobbies: "Baseball, Drawing",
            email: "william.johnson@example.com",
          },
        },
        {
          name: "Sophia Johnson",
          attributes: {
            gender: "female",
            birth: "2015-11-05",
            occupation: "Student",
            location: "Chicago",
            education: "Preschool",
            hobbies: "Dancing, Coloring",
            email: "sophia.johnson@example.com",
          },
        },
      ],
    },
    {
      name: "David Smith",
      attributes: {
        gender: "male",
        birth: "1980-12-03",
        occupation: "Teacher",
        location: "San Francisco",
        education: "Stanford University",
        hobbies: "Cycling, Writing",
        email: "david.smith@example.com",
        phone: "+1 (555) 567-8901",
      },
      children: [
        {
          name: "James Smith",
          attributes: {
            gender: "male",
            birth: "2014-08-20",
            occupation: "Student",
            location: "San Francisco",
            education: "Elementary School",
            hobbies: "Robotics, Swimming",
            email: "james.smith@example.com",
          },
        },
      ],
    },
  ],
}

