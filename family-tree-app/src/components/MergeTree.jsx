"use client"

import { useState, useEffect } from "react"
import { useNavigate } from "react-router-dom"
import { fetchTrees, fetchTreeById, updateTree } from "../services/api"
import "./MergeTree.css"
import { motion, AnimatePresence } from "framer-motion"
import {
  FaTree,
  FaArrowRight,
  FaUsers,
  FaExchangeAlt,
  FaArrowLeft,
  FaCheck,
  FaInfoCircle,
  FaLeaf,
  FaSeedling,
  FaHeart,
  FaGlobe,
} from "react-icons/fa"

const MergeTree = () => {
  const navigate = useNavigate()
  const [availableTrees, setAvailableTrees] = useState([])
  const [sourceTreeId, setSourceTreeId] = useState("")
  const [targetTreeId, setTargetTreeId] = useState("")
  const [sourceTree, setSourceTree] = useState(null)
  const [targetTree, setTargetTree] = useState(null)
  const [targetParents, setTargetParents] = useState([])
  const [selectedParent, setSelectedParent] = useState("")
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState(null)
  const [step, setStep] = useState(1)
  const [mergeInProgress, setMergeInProgress] = useState(false)
  const [mergeSuccess, setMergeSuccess] = useState(false)
  const [scrollY, setScrollY] = useState(0)

  // Handle scroll effects
  useEffect(() => {
    const handleScroll = () => {
      setScrollY(window.scrollY)
    }

    window.addEventListener("scroll", handleScroll)
    return () => window.removeEventListener("scroll", handleScroll)
  }, [])

  // Fetch all available trees
  useEffect(() => {
    const loadTrees = async () => {
      setIsLoading(true)
      try {
        const trees = await fetchTrees()
        setAvailableTrees(trees)
        setError(null)
      } catch (err) {
        console.error("Failed to fetch trees:", err)
        setError("Unable to load family trees. Please try again later.")
        // Try to load from localStorage as fallback
        const savedTrees = localStorage.getItem("familyTrees")
        if (savedTrees) {
          setAvailableTrees(JSON.parse(savedTrees))
        }
      } finally {
        setTimeout(() => {
          setIsLoading(false)
        }, 800) // Add a slight delay for smoother animation
      }
    }
    loadTrees()
  }, [])

  // Load source tree details when selected
  useEffect(() => {
    if (!sourceTreeId) return

    const loadSourceTree = async () => {
      setIsLoading(true)
      try {
        const tree = await fetchTreeById(sourceTreeId)
        setSourceTree(tree)
        setError(null)
      } catch (err) {
        console.error("Failed to fetch source tree:", err)
        setError("Unable to load source tree. Please try again.")
        // Try to load from localStorage as fallback
        const savedTrees = localStorage.getItem("familyTrees")
        if (savedTrees) {
          const trees = JSON.parse(savedTrees)
          const tree = trees.find((t) => t.id === sourceTreeId)
          if (tree) setSourceTree(tree)
        }
      } finally {
        setTimeout(() => {
          setIsLoading(false)
        }, 500) // Add a slight delay for smoother animation
      }
    }

    loadSourceTree()
  }, [sourceTreeId])

  // Load target tree details when selected
  useEffect(() => {
    if (!targetTreeId) return

    const loadTargetTree = async () => {
      setIsLoading(true)
      try {
        const tree = await fetchTreeById(targetTreeId)
        setTargetTree(tree)

        // Extract all potential parents from the target tree
        const parents = extractPotentialParents(tree.treeData)
        setTargetParents(parents)

        setError(null)
      } catch (err) {
        console.error("Failed to fetch target tree:", err)
        setError("Unable to load target tree. Please try again.")
        // Try to load from localStorage as fallback
        const savedTrees = localStorage.getItem("familyTrees")
        if (savedTrees) {
          const trees = JSON.parse(savedTrees)
          const tree = trees.find((t) => t.id === targetTreeId)
          if (tree) {
            setTargetTree(tree)
            const parents = extractPotentialParents(tree.treeData)
            setTargetParents(parents)
          }
        }
      } finally {
        setTimeout(() => {
          setIsLoading(false)
        }, 500) // Add a slight delay for smoother animation
      }
    }

    loadTargetTree()
  }, [targetTreeId])

  // Extract all potential parents from the tree
  const extractPotentialParents = (node, path = [], result = []) => {
    if (!node) return result

    // Add current node as potential parent
    const currentPath = [...path, node.name]
    result.push({
      id: result.length,
      name: node.name,
      path: currentPath.join(" > "),
      node: node,
      gender: node.attributes?.gender || "unknown",
    })

    // Add spouses as potential parents
    if (node.spouses && node.spouses.length > 0) {
      node.spouses.forEach((spouse) => {
        result.push({
          id: result.length,
          name: spouse.name,
          path: [...currentPath, spouse.name].join(" > "),
          node: spouse,
          gender: spouse.attributes?.gender || "unknown",
        })
      })
    }

    // Recursively process children
    if (node.children && node.children.length > 0) {
      node.children.forEach((child) => {
        extractPotentialParents(child, currentPath, result)
      })
    }

    return result
  }

  // Handle source tree selection
  const handleSourceTreeChange = (e) => {
    setSourceTreeId(e.target.value)
    setStep(1) // Reset to step 1 when changing source tree
  }

  // Handle target tree selection
  const handleTargetTreeChange = (e) => {
    const newTargetId = e.target.value
    // Prevent selecting the same tree as source and target
    if (newTargetId === sourceTreeId) {
      alert("Source and target trees cannot be the same")
      return
    }
    setTargetTreeId(newTargetId)
    setSelectedParent("") // Reset selected parent when changing target tree
  }

  // Handle parent selection
  const handleParentChange = (e) => {
    setSelectedParent(e.target.value)
  }

  // Move to next step
  const handleNextStep = () => {
    if (step === 1) {
      if (!sourceTreeId) {
        alert("Please select a source tree")
        return
      }
      setStep(2)
    } else if (step === 2) {
      if (!targetTreeId) {
        alert("Please select a target tree")
        return
      }
      setStep(3)
    }
  }

  // Move to previous step
  const handlePrevStep = () => {
    if (step > 1) setStep(step - 1)
  }

  // Handle the merge operation
  const handleMerge = async () => {
    if (!sourceTree || !targetTree || !selectedParent) {
      alert("Please complete all selections")
      return
    }

    setMergeInProgress(true)

    try {
      // Create a deep copy of the target tree data
      const updatedTargetTree = JSON.parse(JSON.stringify(targetTree))

      // Find the selected parent node in the target tree
      const selectedParentObj = targetParents.find((p) => p.id.toString() === selectedParent)
      if (!selectedParentObj) throw new Error("Selected parent not found")

      // Get the source tree root node (and its spouse if exists)
      const sourceRoot = sourceTree.treeData

      // Create a new child node based on the source tree root
      const newChild = {
        name: sourceRoot.name,
        attributes: sourceRoot.attributes,
        image: sourceRoot.image,
        spouses: sourceRoot.spouses,
        children: sourceRoot.children,
        // Add reference to original tree
        mergedFrom: {
          treeId: sourceTree.id,
          treeName: sourceTree.name,
        },
      }

      // Find the actual parent node in the cloned target tree
      const findNodeInTree = (node, targetName) => {
        if (!node) return null
        if (node.name === targetName) return node

        // Check in children
        if (node.children && node.children.length > 0) {
          for (const child of node.children) {
            const found = findNodeInTree(child, targetName)
            if (found) return found
          }
        }

        // Check in spouses
        if (node.spouses && node.spouses.length > 0) {
          for (const spouse of node.spouses) {
            if (spouse.name === targetName) return spouse
            // Also check in spouse's children if they have any
            if (spouse.children && spouse.children.length > 0) {
              for (const child of spouse.children) {
                const found = findNodeInTree(child, targetName)
                if (found) return found
              }
            }
          }
        }

        return null
      }

      const parentNode = findNodeInTree(updatedTargetTree.treeData, selectedParentObj.name)
      if (!parentNode) throw new Error("Parent node not found in tree structure")

      // Add the new child to the parent's children array
      if (!parentNode.children) parentNode.children = []
      parentNode.children.push(newChild)

      // Update the member count
      const countMembers = (node) => {
        if (!node) return 0
        let count = 1 // Count the node itself

        // Count spouses
        if (node.spouses && node.spouses.length > 0) {
          count += node.spouses.length
        }

        // Count children recursively
        if (node.children && node.children.length > 0) {
          node.children.forEach((child) => {
            count += countMembers(child)
          })
        }

        return count
      }

      updatedTargetTree.memberCount = countMembers(updatedTargetTree.treeData)

      // Save the updated target tree
      await updateTree(targetTree.id, updatedTargetTree)

      // Also update in localStorage as fallback
      const savedTrees = localStorage.getItem("familyTrees")
      if (savedTrees) {
        const trees = JSON.parse(savedTrees)
        const updatedTrees = trees.map((tree) => (tree.id === targetTree.id ? updatedTargetTree : tree))
        localStorage.setItem("familyTrees", JSON.stringify(updatedTrees))
      }

      setMergeSuccess(true)
      setTimeout(() => {
        navigate(`/tree/${targetTree.id}`)
      }, 3000)
    } catch (err) {
      console.error("Failed to merge trees:", err)
      setError("Failed to merge the trees. Please try again.")
    } finally {
      setMergeInProgress(false)
    }
  }

  // Animation variants
  const fadeInUp = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.6 } },
  }

  const staggerContainer = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
        delayChildren: 0.2,
      },
    },
  }

  // Generate random colors for tree cards
  const getRandomColor = (id) => {
    const colors = [
      "linear-gradient(135deg, #FF6B6B, #FFE66D)",
      "linear-gradient(135deg, #4158D0, #C850C0)",
      "linear-gradient(135deg, #0093E9, #80D0C7)",
      "linear-gradient(135deg, #8EC5FC, #E0C3FC)",
      "linear-gradient(135deg, #85FFBD, #FFFB7D)",
      "linear-gradient(135deg, #FBAB7E, #F7CE68)",
      "linear-gradient(135deg, #FA8BFF, #2BD2FF)",
      "linear-gradient(135deg, #FF9A8B, #FF6A88)",
    ]
    return colors[Number.parseInt(id, 10) % colors.length]
  }

  // Floating elements for background animation
  const floatingElements = Array(15)
    .fill()
    .map((_, i) => ({
      id: i,
      x: Math.random() * 100,
      y: Math.random() * 100,
      size: 10 + Math.random() * 20,
      duration: 15 + Math.random() * 20,
      delay: Math.random() * 5,
    }))

  if (isLoading && availableTrees.length === 0) {
    return (
      <div className="merge-tree-page">
        {/* Fixed Background */}
        <div className="fixed-background">
          <div className="bg-overlay"></div>
        </div>

        <div className="loading-container">
          <div className="loading-animation">
            <div className="spinner-ring"></div>
            <FaTree className="spinner-icon" />
          </div>
          <p>Loading your family trees...</p>
          <div className="loading-progress">
            <div className="progress-bar"></div>
          </div>
        </div>
      </div>
    )
  }

  if (error && availableTrees.length === 0) {
    return (
      <div className="merge-tree-page">
        {/* Fixed Background */}
        <div className="fixed-background">
          <div className="bg-overlay"></div>
        </div>

        <motion.div
          className="error-message-container"
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5 }}
        >
          <div className="error-icon">
            <FaInfoCircle />
          </div>
          <h2>Oops! Something went wrong</h2>
          <p>{error}</p>
          <motion.button
            className="back-btn"
            onClick={() => navigate("/")}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            <FaArrowLeft />
            <span>Back to Home</span>
          </motion.button>
        </motion.div>
      </div>
    )
  }

  if (availableTrees.length < 2) {
    return (
      <div className="merge-tree-page">
        {/* Fixed Background */}
        <div className="fixed-background">
          <div className="bg-overlay"></div>
        </div>

        <motion.div
          className="not-enough-trees"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <div className="not-enough-icon">
            <FaTree />
          </div>
          <h2>Not Enough Family Trees</h2>
          <p>You need at least two family trees to perform a merge operation.</p>
          <div className="not-enough-actions">
            <motion.button
              onClick={() => navigate("/create")}
              className="create-tree-btn"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              <FaTree className="btn-icon" />
              <span>Create New Tree</span>
            </motion.button>
            <motion.button
              onClick={() => navigate("/")}
              className="back-btn"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              <FaArrowLeft className="btn-icon" />
              <span>Back to Home</span>
            </motion.button>
          </div>
        </motion.div>
      </div>
    )
  }

  return (
    <div className="merge-tree-page">
      {/* Fixed Background */}
      <div className="fixed-background">
        <div className="bg-overlay"></div>
      </div>

      {/* Floating Elements */}
      <div className="floating-elements-container">
        {floatingElements.map((element) => (
          <div
            key={element.id}
            className="floating-element"
            style={{
              left: `${element.x}%`,
              top: `${element.y}%`,
              animationDuration: `${element.duration}s`,
              animationDelay: `${element.delay}s`,
              fontSize: `${element.size}px`,
            }}
          >
            {element.id % 5 === 0 ? (
              <FaTree />
            ) : element.id % 5 === 1 ? (
              <FaLeaf />
            ) : element.id % 5 === 2 ? (
              <FaSeedling />
            ) : element.id % 5 === 3 ? (
              <FaHeart />
            ) : (
              <FaGlobe />
            )}
          </div>
        ))}
      </div>

      <motion.div
        className="merge-tree-container"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
      >
        <motion.div
          className="merge-tree-header"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
        >
          <h1>Merge Family Trees</h1>
          <p>Combine two family trees by adding one tree as descendants of another</p>
          <div className="header-decoration">
            <span></span>
            <FaTree className="decoration-icon" />
            <span></span>
          </div>
        </motion.div>

        {mergeSuccess ? (
          <motion.div
            className="merge-success"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5 }}
          >
            <div className="success-icon-container">
              <motion.div
                className="success-icon"
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{
                  type: "spring",
                  stiffness: 260,
                  damping: 20,
                  delay: 0.3,
                }}
              >
                <FaCheck />
              </motion.div>
              <div className="success-icon-ring"></div>
            </div>
            <motion.h2
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.5 }}
            >
              Trees Successfully Merged!
            </motion.h2>
            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.7 }}
            >
              Redirecting to the updated family tree...
            </motion.p>
            <motion.div
              className="success-progress"
              initial={{ width: "0%" }}
              animate={{ width: "100%" }}
              transition={{ duration: 3, ease: "linear" }}
            />
          </motion.div>
        ) : (
          <div className="merge-tree-content">
            <motion.div
              className="step-indicator"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.4 }}
            >
              <div className={`step ${step >= 1 ? "active" : ""}`}>
                <div className="step-number">1</div>
                <div className="step-text">Select Source Tree</div>
              </div>
              <div className="step-connector"></div>
              <div className={`step ${step >= 2 ? "active" : ""}`}>
                <div className="step-number">2</div>
                <div className="step-text">Select Target Tree</div>
              </div>
              <div className="step-connector"></div>
              <div className={`step ${step >= 3 ? "active" : ""}`}>
                <div className="step-number">3</div>
                <div className="step-text">Choose Parent</div>
              </div>
            </motion.div>

            {error && (
              <motion.div
                className="error-message"
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4 }}
              >
                <FaInfoCircle className="error-icon" />
                <p>{error}</p>
              </motion.div>
            )}

            <AnimatePresence mode="wait">
              {step === 1 && (
                <motion.div
                  className="form-step"
                  key="step1"
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ duration: 0.5 }}
                >
                  <div className="step-header">
                    <h2>Select Source Tree</h2>
                    <p>This tree will be added as descendants to the target tree</p>
                  </div>

                  <div className="form-group">
                    <label htmlFor="sourceTree">
                      <FaTree className="form-icon" />
                      <span>Source Tree:</span>
                    </label>
                    <select
                      id="sourceTree"
                      value={sourceTreeId}
                      onChange={handleSourceTreeChange}
                      disabled={mergeInProgress}
                      className={sourceTreeId ? "selected" : ""}
                    >
                      <option value="">-- Select a tree --</option>
                      {availableTrees.map((tree) => (
                        <option key={tree.id} value={tree.id}>
                          {tree.name} ({tree.rootCouple})
                        </option>
                      ))}
                    </select>
                  </div>

                  <AnimatePresence>
                    {sourceTree && (
                      <motion.div
                        className="tree-preview source-tree"
                        initial={{ opacity: 0, y: 20, height: 0 }}
                        animate={{ opacity: 1, y: 0, height: "auto" }}
                        exit={{ opacity: 0, y: 20, height: 0 }}
                        transition={{ duration: 0.5 }}
                        style={{
                          "--card-gradient": getRandomColor(sourceTree.id),
                        }}
                      >
                        <div className="preview-header">
                          <h3>Source Tree Details</h3>
                          <div className="tree-icon">
                            <FaTree />
                          </div>
                        </div>
                        <div className="tree-info">
                          <div className="info-item">
                            <span className="info-label">Name:</span>
                            <span className="info-value">{sourceTree.name}</span>
                          </div>
                          <div className="info-item">
                            <span className="info-label">Root Couple:</span>
                            <span className="info-value">{sourceTree.rootCouple}</span>
                          </div>
                          <div className="info-item">
                            <span className="info-label">Members:</span>
                            <span className="info-value">
                              <FaUsers className="info-icon" />
                              {sourceTree.memberCount}
                            </span>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <div className="form-actions">
                    <motion.button
                      className="next-btn"
                      onClick={handleNextStep}
                      disabled={!sourceTreeId || mergeInProgress}
                      whileHover={!(!sourceTreeId || mergeInProgress) ? { scale: 1.05 } : {}}
                      whileTap={!(!sourceTreeId || mergeInProgress) ? { scale: 0.95 } : {}}
                    >
                      <span>Next Step</span>
                      <FaArrowRight className="btn-icon" />
                    </motion.button>
                  </div>
                </motion.div>
              )}

              {step === 2 && (
                <motion.div
                  className="form-step"
                  key="step2"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  transition={{ duration: 0.5 }}
                >
                  <div className="step-header">
                    <h2>Select Target Tree</h2>
                    <p>The source tree will be added to this tree</p>
                  </div>

                  <div className="form-group">
                    <label htmlFor="targetTree">
                      <FaTree className="form-icon" />
                      <span>Target Tree:</span>
                    </label>
                    <select
                      id="targetTree"
                      value={targetTreeId}
                      onChange={handleTargetTreeChange}
                      disabled={mergeInProgress}
                      className={targetTreeId ? "selected" : ""}
                    >
                      <option value="">-- Select a tree --</option>
                      {availableTrees
                        .filter((tree) => tree.id !== sourceTreeId)
                        .map((tree) => (
                          <option key={tree.id} value={tree.id}>
                            {tree.name} ({tree.rootCouple})
                          </option>
                        ))}
                    </select>
                  </div>

                  <AnimatePresence>
                    {targetTree && (
                      <motion.div
                        className="tree-preview target-tree"
                        initial={{ opacity: 0, y: 20, height: 0 }}
                        animate={{ opacity: 1, y: 0, height: "auto" }}
                        exit={{ opacity: 0, y: 20, height: 0 }}
                        transition={{ duration: 0.5 }}
                        style={{
                          "--card-gradient": getRandomColor(targetTree.id),
                        }}
                      >
                        <div className="preview-header">
                          <h3>Target Tree Details</h3>
                          <div className="tree-icon">
                            <FaTree />
                          </div>
                        </div>
                        <div className="tree-info">
                          <div className="info-item">
                            <span className="info-label">Name:</span>
                            <span className="info-value">{targetTree.name}</span>
                          </div>
                          <div className="info-item">
                            <span className="info-label">Root Couple:</span>
                            <span className="info-value">{targetTree.rootCouple}</span>
                          </div>
                          <div className="info-item">
                            <span className="info-label">Members:</span>
                            <span className="info-value">
                              <FaUsers className="info-icon" />
                              {targetTree.memberCount}
                            </span>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <div className="form-actions">
                    <motion.button
                      className="back-btn"
                      onClick={handlePrevStep}
                      disabled={mergeInProgress}
                      whileHover={!mergeInProgress ? { scale: 1.05 } : {}}
                      whileTap={!mergeInProgress ? { scale: 0.95 } : {}}
                    >
                      <FaArrowLeft className="btn-icon" />
                      <span>Previous</span>
                    </motion.button>
                    <motion.button
                      className="next-btn"
                      onClick={handleNextStep}
                      disabled={!targetTreeId || mergeInProgress}
                      whileHover={!(!targetTreeId || mergeInProgress) ? { scale: 1.05 } : {}}
                      whileTap={!(!targetTreeId || mergeInProgress) ? { scale: 0.95 } : {}}
                    >
                      <span>Next Step</span>
                      <FaArrowRight className="btn-icon" />
                    </motion.button>
                  </div>
                </motion.div>
              )}

              {step === 3 && (
                <motion.div
                  className="form-step"
                  key="step3"
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ duration: 0.5 }}
                >
                  <div className="step-header">
                    <h2>Choose Parent</h2>
                    <p>Select the person in the target tree who will be the parent of the source tree's root</p>
                  </div>

                  <div className="form-group">
                    <label htmlFor="parentSelect">
                      <FaUsers className="form-icon" />
                      <span>Parent:</span>
                    </label>
                    <select
                      id="parentSelect"
                      value={selectedParent}
                      onChange={handleParentChange}
                      disabled={mergeInProgress}
                      className={selectedParent ? "selected" : ""}
                    >
                      <option value="">-- Select a parent --</option>
                      {targetParents.map((parent) => (
                        <option key={parent.id} value={parent.id}>
                          {parent.name} ({parent.path})
                        </option>
                      ))}
                    </select>
                  </div>

                  <AnimatePresence>
                    {sourceTree && targetTree && selectedParent && (
                      <motion.div
                        className="merge-preview"
                        initial={{ opacity: 0, y: 20, height: 0 }}
                        animate={{ opacity: 1, y: 0, height: "auto" }}
                        exit={{ opacity: 0, y: 20, height: 0 }}
                        transition={{ duration: 0.5 }}
                      >
                        <div className="preview-header">
                          <h3>Merge Preview</h3>
                          <div className="merge-icon">
                            <FaExchangeAlt />
                          </div>
                        </div>
                        <div className="merge-diagram">
                          <motion.div
                            className="diagram-item"
                            initial={{ opacity: 0, x: -20 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ duration: 0.5, delay: 0.2 }}
                          >
                            <div className="diagram-label">Parent</div>
                            <div className="diagram-node parent-node">
                              {targetParents.find((p) => p.id.toString() === selectedParent)?.name}
                            </div>
                          </motion.div>
                          <motion.div
                            className="diagram-arrow"
                            initial={{ opacity: 0, scale: 0 }}
                            animate={{ opacity: 1, scale: 1 }}
                            transition={{ duration: 0.5, delay: 0.4 }}
                          >
                            <FaArrowRight />
                          </motion.div>
                          <motion.div
                            className="diagram-item"
                            initial={{ opacity: 0, x: 20 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ duration: 0.5, delay: 0.6 }}
                          >
                            <div className="diagram-label">Child (Source Tree Root)</div>
                            <div className="diagram-node child-node">{sourceTree.treeData.name}</div>
                          </motion.div>
                        </div>
                        <motion.p
                          className="merge-note"
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.5, delay: 0.8 }}
                        >
                          <FaInfoCircle className="note-icon" />
                          <span>
                            <strong>Note:</strong> {sourceTree.treeData.name} and all descendants will be added as
                            children of {targetParents.find((p) => p.id.toString() === selectedParent)?.name}.
                          </span>
                        </motion.p>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <div className="form-actions">
                    <motion.button
                      className="back-btn"
                      onClick={handlePrevStep}
                      disabled={mergeInProgress}
                      whileHover={!mergeInProgress ? { scale: 1.05 } : {}}
                      whileTap={!mergeInProgress ? { scale: 0.95 } : {}}
                    >
                      <FaArrowLeft className="btn-icon" />
                      <span>Previous</span>
                    </motion.button>
                    <motion.button
                      className="merge-btn"
                      onClick={handleMerge}
                      disabled={!selectedParent || mergeInProgress}
                      whileHover={!(!selectedParent || mergeInProgress) ? { scale: 1.05 } : {}}
                      whileTap={!(!selectedParent || mergeInProgress) ? { scale: 0.95 } : {}}
                    >
                      <span>{mergeInProgress ? "Merging..." : "Merge Trees"}</span>
                      <FaExchangeAlt className={`btn-icon ${mergeInProgress ? "spinning" : ""}`} />
                    </motion.button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}
      </motion.div>
    </div>
  )
}

export default MergeTree

