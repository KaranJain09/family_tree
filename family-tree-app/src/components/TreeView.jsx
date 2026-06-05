import { useState, useCallback, useEffect, useRef } from "react"
import { useParams, useNavigate } from "react-router-dom"
import Tree from "react-d3-tree"
// import './FamilyTree.css';
import "./TreeView.css"
import { fetchTreeById, updateTree, addFamilyMember, updateFamilyMember } from "../services/api"
import { motion, AnimatePresence } from "framer-motion"
import {
  FaUser,
  FaArrowLeft,
  FaUpload,
  FaCalendarAlt,
  FaPhoneAlt,
  FaTint,
  FaTree,
  FaEdit,
  FaTrashAlt,
  FaCheck,
  FaTimes,
  FaHeart,
  FaUserPlus,
  FaUserFriends,
  FaChild,
  FaSearch,
  FaInfoCircle,
  FaBirthdayCake,
  FaMobileAlt,
} from "react-icons/fa"

const TreeView = () => {
  const { treeId } = useParams()
  const navigate = useNavigate()
  const [treeData, setTreeData] = useState(null)
  const [treeName, setTreeName] = useState("")
  const [showAddMemberForm, setShowAddMemberForm] = useState(false)
  const [showEditMemberForm, setShowEditMemberForm] = useState(false)
  const [memberType, setMemberType] = useState("child")
  const [newMember, setNewMember] = useState({
    name: "",
    birth: "",
    age: "",
    phone: "",
    bloodGroup: "",
    image: "",
    gender: "",
    parentFather: "",
    parentMother: "",
    spouseName: "",
  })
  const [editingMember, setEditingMember] = useState(null)
  const [selectedNode, setSelectedNode] = useState(null)
  const [familyMembers, setFamilyMembers] = useState([])
  const [previewImage, setPreviewImage] = useState(null)
  const [zoomLevel, setZoomLevel] = useState(0.7)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState(null)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [scrollY, setScrollY] = useState(0)
  const [searchTerm, setSearchTerm] = useState("")
  const [filteredMembers, setFilteredMembers] = useState([])
  const [showSearch, setShowSearch] = useState(false)
  const [showTooltip, setShowTooltip] = useState(false)
  const [tooltipContent, setTooltipContent] = useState({ x: 0, y: 0, content: "" })

  const formRef = useRef(null)
  const treeContainerRef = useRef(null)

  const bloodGroups = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"]

  // Handle scroll effects
  useEffect(() => {
    const handleScroll = () => {
      setScrollY(window.scrollY)
    }

    window.addEventListener("scroll", handleScroll)
    return () => window.removeEventListener("scroll", handleScroll)
  }, [])

  useEffect(() => {
    const loadTree = async () => {
      setIsLoading(true)
      try {
        const tree = await fetchTreeById(treeId)
        setTreeData(tree.treeData)
        setTreeName(tree.name)
        const members = extractFamilyMembers(tree.treeData)
        setFamilyMembers(members)
        setFilteredMembers(members)
        setError(null)
      } catch (err) {
        console.error("Failed to fetch tree:", err)
        setError("Failed to load family tree. Please try again later.")
        const savedTrees = localStorage.getItem("familyTrees")
        if (savedTrees) {
          const trees = JSON.parse(savedTrees)
          const currentTree = trees.find((tree) => tree.id === treeId)
          if (currentTree) {
            setTreeData(currentTree.treeData)
            setTreeName(currentTree.name)
            const members = extractFamilyMembers(currentTree.treeData)
            setFamilyMembers(members)
            setFilteredMembers(members)
          } else {
            navigate("/")
          }
        } else {
          navigate("/")
        }
      } finally {
        setTimeout(() => {
          setIsLoading(false)
        }, 1000) // Add a slight delay for smoother animation
      }
    }
    loadTree()
  }, [treeId, navigate])

  // Filter members when search term changes
  useEffect(() => {
    if (!searchTerm.trim()) {
      setFilteredMembers(familyMembers)
      return
    }

    const filtered = familyMembers.filter((member) => member.name.toLowerCase().includes(searchTerm.toLowerCase()))
    setFilteredMembers(filtered)
  }, [searchTerm, familyMembers])

  const extractFamilyMembers = (node, members = []) => {
    if (!node) return members
    members.push({ name: node.name, id: members.length })
    // Handle multiple spouses
    if (node.spouses && node.spouses.length > 0) {
      node.spouses.forEach((spouse) => {
        members.push({ name: spouse.name, id: members.length })
      })
    }
    if (node.children && node.children.length > 0) {
      node.children.forEach((child) => extractFamilyMembers(child, members))
    }
    return members
  }

  const [translate, setTranslate] = useState({ x: 0, y: 0 })
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 })
  const treeContainerRefCallback = useCallback((containerElem) => {
    if (containerElem !== null) {
      const { width, height } = containerElem.getBoundingClientRect()
      setDimensions({ width, height })
      setTranslate({ x: width / 2, y: height / 5 })
    }
  }, [])

  const handleInputChange = (e) => {
    const { name, value } = e.target
    setNewMember((prev) => ({ ...prev, [name]: value }))
  }

  const handleImageChange = (e) => {
    const file = e.target.files[0]
    if (!file) return

    try {
      // Validate file type
      const validImageTypes = ["image/jpeg", "image/png", "image/gif", "image/webp"]
      if (!validImageTypes.includes(file.type)) {
        alert("Please select a valid image file (JPEG, PNG, GIF, WEBP)")
        return
      }

      // Validate file size (max 5MB)
      const maxSize = 5 * 1024 * 1024 // 5MB in bytes
      if (file.size > maxSize) {
        alert("Image is too large. Please select an image under 5MB.")
        return
      }

      // Create image for compression check
      const img = new Image()
      img.crossOrigin = "anonymous" // Add this to avoid CORS issues
      const reader = new FileReader()

      // Set up a timeout to handle hanging image loads
      let imageLoadTimeout

      reader.onload = (event) => {
        // Clear any previous error states
        const errorHandler = () => {
          clearTimeout(imageLoadTimeout)
          alert("Error processing image. Please try another image.")
          // Reset the file input
          e.target.value = ""
        }

        // Set timeout for image loading
        imageLoadTimeout = setTimeout(() => {
          img.onerror = null
          errorHandler()
        }, 10000) // 10 second timeout

        img.onload = () => {
          clearTimeout(imageLoadTimeout)

          try {
            // Compress image if needed
            const canvas = document.createElement("canvas")
            let width = img.width
            let height = img.height

            // Max dimensions
            const maxDimension = 1000 // Reduced from 1200 for better performance

            // Resize if larger than max dimensions while maintaining aspect ratio
            if (width > maxDimension || height > maxDimension) {
              if (width > height) {
                height = Math.round(height * (maxDimension / width))
                width = maxDimension
              } else {
                width = Math.round(width * (maxDimension / height))
                height = maxDimension
              }
            }

            canvas.width = width
            canvas.height = height

            const ctx = canvas.getContext("2d")
            ctx.fillStyle = "#FFFFFF" // White background
            ctx.fillRect(0, 0, width, height)
            ctx.drawImage(img, 0, 0, width, height)

            // Convert to base64 with reduced quality for all image types
            // Lower quality for better performance and storage
            const quality = file.type === "image/jpeg" || file.type === "image/webp" ? 0.7 : 0.8
            const imageData = canvas.toDataURL(file.type, quality)

            // Check if the resulting image data is not too large
            if (imageData.length > 1024 * 1024 * 2) {
              // 2MB limit for base64
              // Further compress if still too large
              const furtherCompressedData = canvas.toDataURL("image/jpeg", 0.5)
              setNewMember((prev) => ({ ...prev, image: furtherCompressedData }))
              setPreviewImage(furtherCompressedData)
              console.log("Image was further compressed for performance")
            } else {
              setNewMember((prev) => ({ ...prev, image: imageData }))
              setPreviewImage(imageData)
            }

            // Clean up
            canvas.width = 1
            canvas.height = 1
            canvas.remove()
          } catch (err) {
            console.error("Error during image processing:", err)
            alert("Failed to process the image. Please try a different image.")
            // Reset the file input
            e.target.value = ""
          }
        }

        img.onerror = errorHandler

        // Set the source to trigger loading
        img.src = event.target.result
      }

      reader.onerror = () => {
        alert("Error reading image file. Please try again.")
        // Reset the file input
        e.target.value = ""
      }

      reader.readAsDataURL(file)
    } catch (err) {
      console.error("Unexpected error during image handling:", err)
      alert("An unexpected error occurred. Please try again.")
      // Reset the file input
      e.target.value = ""
    }
  }

  const handleMemberTypeChange = (e) => {
    setMemberType(e.target.value)
    setNewMember({
      name: "",
      birth: "",
      age: "",
      phone: "",
      bloodGroup: "",
      image: "",
      parentFather: "",
      parentMother: "",
      spouseName: "",
    })
    setPreviewImage(null)
  }

  const findNodeByName = (node, name) => {
    if (!node) return null
    if (node.name === name) return node
    if (node.children) {
      for (const child of node.children) {
        const found = findNodeByName(child, name)
        if (found) return found
      }
    }
    // Check in spouses array instead of single spouse
    if (node.spouses && node.spouses.length > 0) {
      for (const spouse of node.spouses) {
        if (spouse.name === name) return spouse
        if (spouse.children) {
          for (const child of spouse.children) {
            const found = findNodeByName(child, name)
            if (found) return found
          }
        }
      }
    }
    return null
  }

  const addMember = async () => {
    if (!newMember.name) return
    const updatedTreeData = JSON.parse(JSON.stringify(treeData))

    if (memberType === "child") {
      // Require at least one parent
      if (!newMember.parentFather && !newMember.parentMother) {
        alert("Please select at least one parent (father or mother)")
        return
      }

      // Require gender selection
      if (!newMember.gender) {
        alert("Please select a gender for the child")
        return
      }

      // Find parent nodes
      const fatherNode = newMember.parentFather ? findNodeByName(updatedTreeData, newMember.parentFather) : null
      const motherNode = newMember.parentMother ? findNodeByName(updatedTreeData, newMember.parentMother) : null

      // Create parent info for the child
      const parentInfo = {
        fatherId: fatherNode ? newMember.parentFather : "",
        motherId: motherNode ? newMember.parentMother : "",
        fatherName: fatherNode ? newMember.parentFather : "",
        motherName: motherNode ? newMember.parentMother : "",
      }

      // Create the child node
      const childNode = {
        name: newMember.name,
        attributes: {
          birth: newMember.birth,
          age: newMember.age,
          phone: newMember.phone,
          bloodGroup: newMember.bloodGroup,
          role: "Child",
          gender: newMember.gender,
        },
        image: newMember.image,
        spouses: [],
        children: [],
        parentInfo: parentInfo,
      }

      // Determine where to add the child based on parent relationships
      if (fatherNode && motherNode) {
        // Both parents exist
        // Check if the mother is already a spouse of the father
        let motherIsSpouse = false
        if (fatherNode.spouses && fatherNode.spouses.length > 0) {
          motherIsSpouse = fatherNode.spouses.some((spouse) => spouse.name === motherNode.name)
        }

        if (motherIsSpouse) {
          // Mother is already a spouse of father, add child to father's children
          if (!fatherNode.children) fatherNode.children = []
          fatherNode.children.push(childNode)
        } else {
          // Mother is not a spouse of father, complex relationship
          // Add child to father's children with clear mother reference
          if (!fatherNode.children) fatherNode.children = []
          childNode.parentInfo.complexRelationship = true
          // Explicitly mark this as a complex relationship where parents aren't spouses
          childNode.parentInfo.relationshipType = "different_partners"
          fatherNode.children.push(childNode)

          // Also add a reference to the child in the mother's node for better visualization
          if (!motherNode.children) motherNode.children = []
          // We don't push the actual child node to avoid duplication, but we create a reference
          motherNode.childReferences = motherNode.childReferences || []
          motherNode.childReferences.push({
            childName: childNode.name,
            otherParentName: fatherNode.name,
            relationshipType: "different_partners",
          })
        }
      } else if (fatherNode) {
        // Only father exists
        if (!fatherNode.children) fatherNode.children = []
        childNode.parentInfo.singleParent = "father"
        fatherNode.children.push(childNode)
      } else if (motherNode) {
        // Only mother exists
        if (!motherNode.children) motherNode.children = []
        childNode.parentInfo.singleParent = "mother"
        motherNode.children.push(childNode)
      }
    } else if (memberType === "spouse") {
      if (!newMember.spouseName) {
        alert("Please select a person to add spouse to")
        return
      }

      // Require gender selection
      if (!newMember.gender) {
        alert("Please select a gender for the spouse")
        return
      }

      const personNode = findNodeByName(updatedTreeData, newMember.spouseName)
      if (personNode) {
        // Initialize spouses array if it doesn't exist
        if (!personNode.spouses) personNode.spouses = []

        // Create the spouse node
        const spouseNode = {
          name: newMember.name,
          attributes: {
            birth: newMember.birth,
            age: newMember.age,
            phone: newMember.phone,
            bloodGroup: newMember.bloodGroup,
            role: "Spouse",
            gender: newMember.gender,
          },
          image: newMember.image,
          spouses: [],
          children: [],
        }

        // Add the new spouse to the spouses array
        personNode.spouses.push(spouseNode)
      }
    }

    try {
      setTreeData(updatedTreeData)
      const updatedMembers = extractFamilyMembers(updatedTreeData)
      setFamilyMembers(updatedMembers)

      // Calculate the actual member count based on the updated tree data
      const newMemberCount = updatedMembers.length

      // Update in backend with the accurate member count
      await addFamilyMember(treeId, updatedTreeData, newMemberCount)

      // Update in localStorage with the accurate member count
      const savedTrees = localStorage.getItem("familyTrees")
      if (savedTrees) {
        const trees = JSON.parse(savedTrees)
        const treeIndex = trees.findIndex((tree) => tree.id === treeId)
        if (treeIndex !== -1) {
          trees[treeIndex].treeData = updatedTreeData
          trees[treeIndex].memberCount = newMemberCount // Use the calculated count instead of incrementing
          localStorage.setItem("familyTrees", JSON.stringify(trees))
        }
      }
      setNewMember({
        name: "",
        birth: "",
        age: "",
        phone: "",
        bloodGroup: "",
        image: "",
        parentFather: "",
        parentMother: "",
        spouseName: "",
      })
      setPreviewImage(null)
      setShowAddMemberForm(false)
    } catch (error) {
      console.error("Error adding family member:", error)
      alert("Failed to add family member. Please try again.")
    }
  }

  const updateMember = async () => {
    if (!editingMember || !selectedNode) return
    const updatedTreeData = JSON.parse(JSON.stringify(treeData))
    const nodeToUpdate = findNodeByName(updatedTreeData, selectedNode.name)
    if (nodeToUpdate) {
      nodeToUpdate.name = editingMember.name
      nodeToUpdate.attributes = {
        ...nodeToUpdate.attributes,
        birth: editingMember.birth,
        age: editingMember.age,
        phone: editingMember.phone,
        bloodGroup: editingMember.bloodGroup,
        gender: editingMember.gender,
      }
      nodeToUpdate.image = editingMember.image
      try {
        setTreeData(updatedTreeData)
        const updatedMembers = extractFamilyMembers(updatedTreeData)
        setFamilyMembers(updatedMembers)
        await updateFamilyMember(treeId, selectedNode.name, updatedTreeData)
        const savedTrees = localStorage.getItem("familyTrees")
        if (savedTrees) {
          const trees = JSON.parse(savedTrees)
          const treeIndex = trees.findIndex((tree) => tree.id === treeId)
          if (treeIndex !== -1) {
            trees[treeIndex].treeData = updatedTreeData
            localStorage.setItem("familyTrees", JSON.stringify(trees))
          }
        }
        setEditingMember(null)
        setSelectedNode(null)
        setPreviewImage(null)
        setShowEditMemberForm(false)
      } catch (error) {
        console.error("Error updating family member:", error)
        alert("Failed to update family member. Please try again.")
      }
    }
  }

  // Function to delete a family member
  const deleteMember = async () => {
    if (!selectedNode) return

    const updatedTreeData = JSON.parse(JSON.stringify(treeData))

    // Function to remove a node from the tree
    const removeNode = (tree, nodeName) => {
      // Can't remove the root node
      if (!tree || tree.name === nodeName) return false

      // Check if the node to remove is in the children array
      if (tree.children && tree.children.length > 0) {
        const childIndex = tree.children.findIndex((child) => child.name === nodeName)
        if (childIndex !== -1) {
          // Remove the child
          tree.children.splice(childIndex, 1)
          return true
        }

        // Recursively check children
        for (const child of tree.children) {
          if (removeNode(child, nodeName)) return true
        }
      }

      // Check if the node to remove is in the spouses array
      if (tree.spouses && tree.spouses.length > 0) {
        const spouseIndex = tree.spouses.findIndex((spouse) => spouse.name === nodeName)
        if (spouseIndex !== -1) {
          // Remove the spouse
          tree.spouses.splice(spouseIndex, 1)
          return true
        }

        // Recursively check spouses' children
        for (const spouse of tree.spouses) {
          if (spouse.children && spouse.children.length > 0) {
            for (const child of spouse.children) {
              if (removeNode(child, nodeName)) return true
            }
          }
        }
      }

      return false
    }

    // Attempt to remove the node
    const removed = removeNode(updatedTreeData, selectedNode.name)

    if (removed) {
      try {
        setTreeData(updatedTreeData)
        const updatedMembers = extractFamilyMembers(updatedTreeData)
        setFamilyMembers(updatedMembers)

        // Calculate the new member count - this is the key fix for the member count issue
        const newMemberCount = updatedMembers.length

        // Update in backend with the updated member count
        await updateTree(treeId, {
          treeData: updatedTreeData,
          memberCount: newMemberCount,
        })

        // Update in localStorage
        const savedTrees = localStorage.getItem("familyTrees")
        if (savedTrees) {
          const trees = JSON.parse(savedTrees)
          const treeIndex = trees.findIndex((tree) => tree.id === treeId)
          if (treeIndex !== -1) {
            trees[treeIndex].treeData = updatedTreeData
            trees[treeIndex].memberCount = newMemberCount
            localStorage.setItem("familyTrees", JSON.stringify(trees))
          }
        }

        // Reset states
        setSelectedNode(null)
        setEditingMember(null)
        setShowEditMemberForm(false)
        setShowDeleteConfirm(false)

        alert("Family member deleted successfully")
      } catch (error) {
        console.error("Error deleting family member:", error)
        alert("Failed to delete family member. Please try again.")
      }
    } else {
      alert("Could not delete the selected member. They may be the root of the tree.")
    }
  }

  // Helper function to render member image with error handling
  const renderMemberImage = (member, onClick) => {
    const defaultImage = "https://cdn-icons-png.flaticon.com/512/1077/1077114.png"
    const circleRadius = 40; // Match the circle's radius
    const imageSize = circleRadius * 2; // Diameter of the circle
    const imageOffset = -circleRadius; // Center the image
    // If member has no image, show default
    if (!member.image) {
      return (
        <image
          href={defaultImage}
          x={imageOffset}
          y={imageOffset}
          width={imageSize}
          height={imageSize}
          className="node-image default-image"
          onClick={onClick}
          clipPath="url(#circleClip)"
        />
      )
    }

    // Otherwise show the member's image with error fallback
    return (
      <image
        href={member.image}
        x={imageOffset}
        y={imageOffset}
        width={imageSize}
        height={imageSize}
        className="node-image"
        clipPath="url(#circleClip)"
        onClick={onClick}
        onError={(e) => {
          // If image fails to load, replace with default
          e.target.setAttribute("href", defaultImage);
          e.target.setAttribute("x", imageOffset);
          e.target.setAttribute("y", imageOffset);
          e.target.setAttribute("width", imageSize);
          e.target.setAttribute("height", imageSize);
          e.target.classList.add("default-image");
        }}
      />
    )
  }

  const handleNodeMouseOverS = (spouse, evt) => {
    const defaultImage = "https://cdn-icons-png.flaticon.com/512/1077/1077114.png";
    if (!spouse) return

    const content = (
      <div className="node-tooltip-content">
        <img
        src={spouse.image || defaultImage}
        alt={spouse.name}
        className="tooltip-image"
        onError={(e) => {
          e.target.src = defaultImage;
        }}
      />
        <h3>{spouse.name}</h3>
        <p>
          <FaUser /> {spouse.attributes?.role || "Member"}{" "}
          {spouse.attributes?.gender === "male" ? "♂" : spouse.attributes?.gender === "female" ? "♀" : ""}
        </p>
        {spouse.attributes?.birth && (
          <p>
            <FaBirthdayCake /> Born: {spouse.attributes.birth}
          </p>
        )}
        {spouse.attributes?.age && (
          <p>
            <FaCalendarAlt /> Age: {spouse.attributes.age}
          </p>
        )}
        {spouse.attributes?.phone && (
          <p>
            <FaMobileAlt /> Phone: {spouse.attributes.phone}
          </p>
        )}
        {spouse.attributes?.bloodGroup && (
          <p>
            <FaTint /> Blood Group: {spouse.attributes.bloodGroup}
          </p>
        )}
      </div>
    )

    setTooltipContent({
      x: evt.clientX,
      y: evt.clientY - 150,
      content: content,
    })

    setShowTooltip(true)
  }

  // Show tooltip with member details
  const handleNodeMouseOver = (nodeDatum, evt) => {
    const defaultImage = "https://cdn-icons-png.flaticon.com/512/1077/1077114.png";
    if (!nodeDatum) return

    const content = (
      <div className="node-tooltip-content">
        <img
        src={nodeDatum.image || defaultImage}
        alt={nodeDatum.name}
        className="tooltip-image"
        onError={(e) => {
          e.target.src = defaultImage;
        }}
      />
        <h3>{nodeDatum.name}</h3>
        <p>
          <FaUser /> {nodeDatum.attributes?.role || "Member"}{" "}
          {nodeDatum.attributes?.gender === "male" ? "♂" : nodeDatum.attributes?.gender === "female" ? "♀" : ""}
        </p>
        {nodeDatum.attributes?.birth && (
          <p>
            <FaBirthdayCake /> Born: {nodeDatum.attributes.birth}
          </p>
        )}
        {nodeDatum.attributes?.age && (
          <p>
            <FaCalendarAlt /> Age: {nodeDatum.attributes.age}
          </p>
        )}
        {nodeDatum.attributes?.phone && (
          <p>
            <FaMobileAlt /> Phone: {nodeDatum.attributes.phone}
          </p>
        )}
        {nodeDatum.attributes?.bloodGroup && (
          <p>
            <FaTint /> Blood Group: {nodeDatum.attributes.bloodGroup}
          </p>
        )}
      </div>
    )

    setTooltipContent({
      x: evt.clientX,
      y: evt.clientY -150,
      content: content,
    })

    setShowTooltip(true)
  }

  const handleNodeMouseOut = () => {
    setShowTooltip(false)
  }

  const renderFamilyNode = ({ nodeDatum, toggleNode }) => {
    const hasSpouses = nodeDatum.spouses && nodeDatum.spouses.length > 0
    const hasComplexRelationship = nodeDatum.parentInfo && nodeDatum.parentInfo.complexRelationship
    const hasParentInfo = nodeDatum.parentInfo && (nodeDatum.parentInfo.fatherName || nodeDatum.parentInfo.motherName)
    const hasDifferentPartners = nodeDatum.parentInfo && nodeDatum.parentInfo.relationshipType === "different_partners"
    const hasSingleParent = nodeDatum.parentInfo && nodeDatum.parentInfo.singleParent
    const hasChildReferences = nodeDatum.childReferences && nodeDatum.childReferences.length > 0

    // Determine node style based on gender and relationship type
    let nodeClass = "node-circle"
    if (hasComplexRelationship) nodeClass += " complex-relationship"
    if (hasDifferentPartners) nodeClass += " different-partners"
    if (nodeDatum.attributes?.gender === "male") nodeClass += " male-node"
    else if (nodeDatum.attributes?.gender === "female") nodeClass += " female-node"

    // Collect additional texts into an array
    const additionalTexts = []
    if (hasComplexRelationship) {
      additionalTexts.push(
        `Parents: ${nodeDatum.parentInfo.fatherName || "Unknown"} & ${nodeDatum.parentInfo.motherName || "Unknown"}`,
      )
    }
    if (hasSingleParent) {
      additionalTexts.push(
        `${nodeDatum.parentInfo.singleParent === "father" ? "Father only" : "Mother only"}: ${
          nodeDatum.parentInfo.singleParent === "father"
            ? nodeDatum.parentInfo.fatherName
            : nodeDatum.parentInfo.motherName
        }`,
      )
    }
    if (hasChildReferences) {
      additionalTexts.push(
        `Shared children with: ${nodeDatum.childReferences.map((ref) => ref.otherParentName).join(", ")}`,
      )
    }

    // Render additional texts with incremental y positions
    const additionalTextElements = additionalTexts.map((text, index) => (
      <text key={index} className="node-attributes additional-text" textAnchor="middle" y={145 + index * 15}>
        {text}
      </text>
    ))
    console.log(nodeDatum.spouses);

    return (
      <g>
        <g
          className="node-my-container"
          onMouseOver={(evt) => handleNodeMouseOver(nodeDatum, evt)}
          onMouseOut={handleNodeMouseOut}
          >
          <circle className={nodeClass} r={40} onClick={toggleNode} />
          {hasParentInfo && (
            <circle
              className="parent-indicator"
              r={5}
              cy="-40"
              fill={
                hasDifferentPartners
                  ? "#E91E63"
                  : hasSingleParent
                    ? "#FFC107"
                    : nodeDatum.parentInfo.fatherName && nodeDatum.parentInfo.motherName
                      ? "#4CAF50"
                      : "#FFC107"
              }
              title={`Parents: ${nodeDatum.parentInfo.fatherName || "Unknown"} & ${nodeDatum.parentInfo.motherName || "Unknown"}`}
            />
          )}
          {renderMemberImage(nodeDatum, () => handleEditMember(nodeDatum))}
          <text className="node-my-family-name" textAnchor="middle" y="60" onClick={() => handleEditMember(nodeDatum)}>
            {nodeDatum.name}
          </text>
          <text className="node-attributes" textAnchor="middle" y="80">
            {nodeDatum.attributes?.role}
          </text>
          <text className="node-attributes" textAnchor="middle" y="95">
            {nodeDatum.attributes?.gender &&
              `${nodeDatum.attributes.gender === "male" ? "♂" : nodeDatum.attributes.gender === "female" ? "♀" : "⚧"}`}
          </text>
          {/* <text className="node-attributes" textAnchor="middle" y="110">
            {nodeDatum.attributes?.birth && `Born: ${nodeDatum.attributes.birth}`}
          </text>
          <text className="node-attributes" textAnchor="middle" y="125">
            {nodeDatum.attributes?.phone && `📞 ${nodeDatum.attributes.phone}`}
          </text>
          <text className="node-attributes" textAnchor="middle" y="140">
            {nodeDatum.attributes?.bloodGroup && `🩸 ${nodeDatum.attributes.bloodGroup}`}
          </text> */}
          {/* Render the additional text elements */}
          {additionalTextElements}
          <foreignObject x="-15" y="-60" width="30" height="30" className="edit-button-container">
            <div
              xmlns="http://www.w3.org/1999/xhtml"
              className="node-edit-btn"
              onClick={() => handleEditMember(nodeDatum)}
            >
              <FaEdit />
            </div>
          </foreignObject>
        </g>

        {/* Render multiple spouses */}
        {hasSpouses &&
          nodeDatum.spouses.map((spouse, index) => (
            <g
              key={index}
              transform={`translate(${120 * (index + 1)}, 0)`}
              className="node-my-container"
              onMouseOver={(evt) => handleNodeMouseOverS(spouse, evt)}
              onMouseOut={handleNodeMouseOut}
            >
              <circle
                className={`node-circle spouse-circle ${
                  spouse.attributes?.gender === "male"
                    ? "male-node"
                    : spouse.attributes?.gender === "female"
                      ? "female-node"
                      : ""
                }`}
                r={40}
                onClick={toggleNode}
              />
              {renderMemberImage(spouse, () => handleEditMember(spouse))}
              <text className="node-my-family-name" textAnchor="middle" y="60" onClick={() => handleEditMember(spouse)}>
                {spouse.name}
              </text>
              <text className="node-my-family-attributes" textAnchor="middle" y="80">
                {spouse.attributes?.role}
              </text>
              <text className="node-attributes" textAnchor="middle" y="95">
                {spouse.attributes?.gender &&
                  `${spouse.attributes.gender === "male" ? "♂" : spouse.attributes.gender === "female" ? "♀" : "⚧"}`}
              </text>
              {/* <text className="node-attributes" textAnchor="middle" y="110">
                {spouse.attributes?.birth && `Born: ${spouse.attributes.birth}`}
              </text>
              <text className="node-attributes" textAnchor="middle" y="125">
                {spouse.attributes?.phone && `📞 ${spouse.attributes.phone}`}
              </text>
              <text className="node-attributes" textAnchor="middle" y="140">
                {spouse.attributes?.bloodGroup && `🩸 ${spouse.attributes.bloodGroup}`}
              </text> */}
              <foreignObject x="-15" y="-60" width="30" height="30" className="edit-button-container">
                <div
                  xmlns="http://www.w3.org/1999/xhtml"
                  className="node-edit-btn"
                  onClick={() => handleEditMember(spouse)}
                >
                  <FaEdit />
                </div>
              </foreignObject>
              <line x1="-40" y1="0" x2="-80" y2="0" stroke="#ff6b6b" strokeWidth="4" className="spouse-connection" />
            </g>
          ))}
      </g>
    )
  }

  const handleEditMember = (member) => {
    setSelectedNode(member)
    setEditingMember({
      name: member.name,
      birth: member.attributes?.birth || "",
      age: member.attributes?.age || "",
      phone: member.attributes?.phone || "",
      bloodGroup: member.attributes?.bloodGroup || "",
      gender: member.attributes?.gender || "",
      image: member.image || "",
    })
    if (member.image) {
      setPreviewImage(member.image)
    } else {
      setPreviewImage(null)
    }
    setShowEditMemberForm(true)
    setTimeout(() => {
      if (formRef.current) {
        formRef.current.scrollIntoView({ behavior: "smooth" })
      }
    }, 100)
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

  return (
    <div className="tree-view-page">
      {/* Fixed Background */}
      <div className="fixed-background">
        {/* <div className="bg-overlay"></div> */}
      </div>

      {error ? (
        <motion.div
          className="error-message"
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
      ) : isLoading ? (
        <div className="loading-container">
          <div className="loading-animation">
            <div className="spinner-ring"></div>
            <FaTree className="spinner-icon" />
          </div>
          <p>Loading your family tree...</p>
          <div className="loading-progress">
            <div className="progress-bar"></div>
          </div>
        </div>
      ) : (
        <>
          <motion.div
            className={`tree-header ${scrollY > 50 ? "scrolled" : ""}`}
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <div className="header-content">
              <div className="header-title">
                <h1>{treeName}</h1>
                <div className="title-decoration">
                  <span></span>
                  <FaTree />
                  <span></span>
                </div>
              </div>
              <div className="tree-actions">
                <motion.button
                  className="search-toggle-btn"
                  onClick={() => setShowSearch(!showSearch)}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  <FaSearch />
                  <span>{showSearch ? "Hide Search" : "Search Members"}</span>
                </motion.button>
                <motion.button
                  className="add-member-btn"
                  onClick={() => setShowAddMemberForm(!showAddMemberForm)}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  {showAddMemberForm ? <FaTimes /> : <FaUserPlus />}
                  <span>{showAddMemberForm ? "Cancel" : "Add Family Member"}</span>
                </motion.button>
                <motion.button
                  className="back-btn"
                  onClick={() => navigate("/")}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  <FaArrowLeft />
                  <span>Back to Trees</span>
                </motion.button>
              </div>
            </div>

            <AnimatePresence>
              {showSearch && (
                <motion.div
                  className="search-container"
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.3 }}
                >
                  <div className="search-input-container">
                    <FaSearch className="search-icon" />
                    <input
                      type="text"
                      placeholder="Search family members..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="search-input"
                    />
                    {searchTerm && (
                      <button className="clear-search-btn" onClick={() => setSearchTerm("")}>
                        <FaTimes />
                      </button>
                    )}
                  </div>

                  {searchTerm && (
                    <div className="search-results">
                      {filteredMembers.length === 0 ? (
                        <p className="no-results">No members found matching "{searchTerm}"</p>
                      ) : (
                        <ul className="results-list">
                          {filteredMembers.map((member, index) => (
                            <motion.li
                              key={member.id}
                              className="result-item"
                              initial={{ opacity: 0, y: 10 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{ delay: index * 0.05 }}
                              onClick={() => {
                                const node = findNodeByName(treeData, member.name)
                                if (node) {
                                  handleEditMember(node)
                                  setSearchTerm("")
                                  setShowSearch(false)
                                }
                              }}
                            >
                              <FaUser className="result-icon" />
                              <span>{member.name}</span>
                            </motion.li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>

          <AnimatePresence>
            {showAddMemberForm && (
              <motion.div
                className="add-member-form"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ duration: 0.4 }}
              >
                <div className="form-header">
                  <h2>Add New Family Member</h2>
                  <div className="form-header-decoration">
                    <span></span>
                    <FaUserPlus className="form-icon" />
                    <span></span>
                  </div>
                </div>

                <div className="member-type-selector">
                  <label className={memberType === "child" ? "active" : ""}>
                    <input
                      type="radio"
                      name="memberType"
                      value="child"
                      checked={memberType === "child"}
                      onChange={handleMemberTypeChange}
                    />
                    <FaChild className="type-icon" />
                    <span>Add Child</span>
                  </label>
                  <label className={memberType === "spouse" ? "active" : ""}>
                    <input
                      type="radio"
                      name="memberType"
                      value="spouse"
                      checked={memberType === "spouse"}
                      onChange={handleMemberTypeChange}
                    />
                    <FaUserFriends className="type-icon" />
                    <span>Add Spouse</span>
                  </label>
                </div>

                <div className="form-content">
                  <div className="member-image-container">
                    {previewImage ? (
                      <div className="image-preview-wrapper">
                        <img src={previewImage || "/placeholder.svg"} alt="Member" className="member-image-preview" />
                        <div className="image-preview-overlay">
                          <FaEdit />
                        </div>
                      </div>
                    ) : (
                      <div className="member-image-placeholder">
                        <FaUser />
                      </div>
                    )}
                    <input
                      type="file"
                      id="memberImage"
                      accept="image/*"
                      onChange={handleImageChange}
                      className="image-input"
                    />
                    <label htmlFor="memberImage" className="image-input-label">
                      <FaUpload />
                      <span>{previewImage ? "Change Photo" : "Upload Photo"}</span>
                    </label>
                    <p className="image-input-help">Select an image (JPEG, PNG, GIF, WEBP) under 5MB</p>
                  </div>

                  <div className="form-fields">
                    <div className="form-group">
                      <label>
                        <FaUser className="field-icon" />
                        <span>Name</span>
                      </label>
                      <input
                        type="text"
                        name="name"
                        value={newMember.name}
                        onChange={handleInputChange}
                        placeholder="Enter name"
                        required
                      />
                    </div>

                    <div className="form-group">
                      <label>
                        <FaCalendarAlt className="field-icon" />
                        <span>Date of Birth</span>
                      </label>
                      <input type="date" name="birth" value={newMember.birth} onChange={handleInputChange} />
                    </div>

                    <div className="form-group">
                      <label>
                        <span className="field-icon">Age</span>
                      </label>
                      <input
                        type="number"
                        name="age"
                        value={newMember.age}
                        onChange={handleInputChange}
                        placeholder="e.g., 35"
                      />
                    </div>

                    <div className="form-group">
                      <label>
                        <FaPhoneAlt className="field-icon" />
                        <span>Phone Number</span>
                      </label>
                      <input
                        type="tel"
                        name="phone"
                        value={newMember.phone}
                        onChange={handleInputChange}
                        placeholder="e.g., 5551234567"
                      />
                    </div>

                    <div className="form-group">
                      <label>
                        <FaTint className="field-icon" />
                        <span>Blood Group</span>
                      </label>
                      <select name="bloodGroup" value={newMember.bloodGroup} onChange={handleInputChange}>
                        <option value="">Select Blood Group</option>
                        {bloodGroups.map((group) => (
                          <option key={group} value={group}>
                            {group}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="form-group">
                      <label>
                        <span className="field-icon">Gender</span>
                      </label>
                      <select name="gender" value={newMember.gender} onChange={handleInputChange} required>
                        <option value="">Select Gender</option>
                        <option value="male">Male</option>
                        <option value="female">Female</option>
                        <option value="other">Other</option>
                      </select>
                    </div>

                    {memberType === "child" && (
                      <>
                        <div className="form-group">
                          <label>
                            <span className="field-icon">Father (Optional)</span>
                          </label>
                          <select name="parentFather" value={newMember.parentFather} onChange={handleInputChange}>
                            <option value="">Select Father</option>
                            {familyMembers.map((member) => (
                              <option key={member.id} value={member.name}>
                                {member.name}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="form-group">
                          <label>
                            <span className="field-icon">Mother (Optional)</span>
                          </label>
                          <select name="parentMother" value={newMember.parentMother} onChange={handleInputChange}>
                            <option value="">Select Mother</option>
                            {familyMembers.map((member) => (
                              <option key={member.id} value={member.name}>
                                {member.name}
                              </option>
                            ))}
                          </select>
                          <p className="form-help-text">At least one parent must be selected</p>
                        </div>
                      </>
                    )}

                    {memberType === "spouse" && (
                      <div className="form-group spouse-group">
                        <label>
                          <FaHeart className="field-icon" />
                          <span>Spouse of</span>
                        </label>
                        <select name="spouseName" value={newMember.spouseName} onChange={handleInputChange} required>
                          <option value="">Select Person</option>
                          {familyMembers.map((member) => (
                            <option key={member.id} value={member.name}>
                              {member.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                  </div>

                  <motion.button
                    className="add-btn"
                    onClick={addMember}
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                  >
                    <FaUserPlus className="btn-icon" />
                    <span>Add Member</span>
                  </motion.button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <AnimatePresence>
            {showEditMemberForm && (
              <motion.div
                className="add-member-form edit-form"
                ref={formRef}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ duration: 0.4 }}
              >
                <div className="form-header">
                  <h2>Edit Family Member</h2>
                  <div className="form-header-decoration">
                    <span></span>
                    <FaEdit className="form-icon" />
                    <span></span>
                  </div>
                </div>

                <div className="form-content">
                  <div className="member-image-container">
                    {previewImage ? (
                      <div className="image-preview-wrapper">
                        <img src={previewImage || "/placeholder.svg"} alt="Member" className="member-image-preview" />
                        <div className="image-preview-overlay">
                          <FaEdit />
                        </div>
                      </div>
                    ) : (
                      <div className="member-image-placeholder">
                        <FaUser />
                      </div>
                    )}
                    <input
                      type="file"
                      id="editMemberImage"
                      accept="image/*"
                      onChange={(e) => {
                        handleImageChange(e)
                        // Update the editingMember state with the new image when it's set in newMember
                        const updateEditingMemberImage = () => {
                          if (newMember.image) {
                            setEditingMember((prev) => ({ ...prev, image: newMember.image }))
                          }
                        }
                        // Use setTimeout to ensure newMember has been updated
                        setTimeout(updateEditingMemberImage, 100)
                      }}
                      className="image-input"
                    />
                    <label htmlFor="editMemberImage" className="image-input-label">
                      <FaUpload />
                      <span>Update Photo</span>
                    </label>
                    <p className="image-input-help">Select an image (JPEG, PNG, GIF, WEBP) under 5MB</p>
                  </div>

                  <div className="form-fields">
                    <div className="form-group">
                      <label>
                        <FaUser className="field-icon" />
                        <span>Name</span>
                      </label>
                      <input
                        type="text"
                        name="name"
                        value={editingMember?.name || ""}
                        onChange={(e) => setEditingMember({ ...editingMember, name: e.target.value })}
                        placeholder="Enter name"
                        required
                      />
                    </div>

                    <div className="form-group">
                      <label>
                        <FaCalendarAlt className="field-icon" />
                        <span>Date of Birth</span>
                      </label>
                      <input
                        type="date"
                        name="birth"
                        value={editingMember?.birth || ""}
                        onChange={(e) => setEditingMember({ ...editingMember, birth: e.target.value })}
                      />
                    </div>

                    <div className="form-group">
                      <label>
                        <span className="field-icon">Age</span>
                      </label>
                      <input
                        type="number"
                        name="age"
                        value={editingMember?.age || ""}
                        onChange={(e) => setEditingMember({ ...editingMember, age: e.target.value })}
                        placeholder="e.g., 35"
                      />
                    </div>

                    <div className="form-group">
                      <label>
                        <FaPhoneAlt className="field-icon" />
                        <span>Phone Number</span>
                      </label>
                      <input
                        type="tel"
                        name="phone"
                        value={editingMember?.phone || ""}
                        onChange={(e) => setEditingMember({ ...editingMember, phone: e.target.value })}
                        placeholder="e.g., 5551234567"
                      />
                    </div>

                    <div className="form-group">
                      <label>
                        <FaTint className="field-icon" />
                        <span>Blood Group</span>
                      </label>
                      <select
                        name="bloodGroup"
                        value={editingMember?.bloodGroup || ""}
                        onChange={(e) => setEditingMember({ ...editingMember, bloodGroup: e.target.value })}
                      >
                        <option value="">Select Blood Group</option>
                        {bloodGroups.map((group) => (
                          <option key={group} value={group}>
                            {group}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="form-group">
                      <label>
                        <span className="field-icon">Gender</span>
                      </label>
                      <select
                        name="gender"
                        value={editingMember?.gender || ""}
                        onChange={(e) => setEditingMember({ ...editingMember, gender: e.target.value })}
                      >
                        <option value="">Select Gender</option>
                        <option value="male">Male</option>
                        <option value="female">Female</option>
                        <option value="other">Other</option>
                      </select>
                    </div>
                  </div>

                  <div className="edit-form-actions">
                    <motion.button
                      className="update-btn"
                      onClick={updateMember}
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                    >
                      <FaCheck className="btn-icon" />
                      <span>Update Member</span>
                    </motion.button>

                    <motion.button
                      className="cancel-btn"
                      onClick={() => {
                        setShowEditMemberForm(false)
                        setEditingMember(null)
                        setSelectedNode(null)
                        setPreviewImage(null)
                      }}
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                    >
                      <FaTimes className="btn-icon" />
                      <span>Cancel</span>
                    </motion.button>

                    <motion.button
                      className="delete-btn"
                      onClick={() => setShowDeleteConfirm(true)}
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                    >
                      <FaTrashAlt className="btn-icon" />
                      <span>Delete</span>
                    </motion.button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Delete confirmation modal */}
          <AnimatePresence>
            {showDeleteConfirm && (
              <motion.div
                className="delete-confirm-modal"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              >
                <motion.div
                  className="delete-confirm-content"
                  initial={{ scale: 0.9, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.9, opacity: 0 }}
                  transition={{ type: "spring", damping: 25 }}
                >
                  <div className="delete-icon">
                    <FaTrashAlt />
                  </div>
                  <h3>Confirm Deletion</h3>
                  <p>
                    Are you sure you want to delete <strong>{selectedNode?.name}</strong>?
                  </p>
                  <p className="warning">This action cannot be undone.</p>
                  <div className="delete-confirm-actions">
                    <motion.button
                      className="delete-confirm-btn"
                      onClick={deleteMember}
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                    >
                      <FaTrashAlt className="btn-icon" />
                      <span>Delete</span>
                    </motion.button>

                    <motion.button
                      className="delete-cancel-btn"
                      onClick={() => setShowDeleteConfirm(false)}
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                    >
                      <FaTimes className="btn-icon" />
                      <span>Cancel</span>
                    </motion.button>
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>

          <motion.div
            className="family-tree-container"
            ref={treeContainerRefCallback}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.8, delay: 0.3 }}
          >
            <svg style={{ position: "absolute", width: 0, height: 0 }}>
              <defs>
                <clipPath id="circleClip">
                  <circle cx="0" cy="0" r="40" />
                </clipPath>
              </defs>
            </svg>
            <div className="tree-wrapper">
              {treeData && dimensions.width > 0 && (
                <Tree
                  data={treeData}
                  translate={translate}
                  orientation="vertical"
                  scaleExtent={{ min: 0.5, max: 2.5 }}
                  renderCustomNodeElement={renderFamilyNode}
                  pathClassFunc={() => "custom-path"}
                  separation={{ siblings: 1.5, nonSiblings: 1.5 }}
                  zoom={0.9}
                  enableLegacyTransitions={true}
                  transitionDuration={500}
                  nodeSize={{ x: 200, y: 300 }}
                  pathFunc="step"
                  collapsible={true}
                  zoomable={true}
                  centerNode={true}
                />
              )}
            </div>

            {/* Node tooltip */}
            {showTooltip && (
              <div
                className="node-tooltip"
                style={{
                  left: `${tooltipContent.x + 15}px`,
                  top: `${tooltipContent.y - 15}px`,
                }}
              >
                {tooltipContent.content}
              </div>
            )}

            {/* Legend */}
            <div className="tree-legend">
              <div className="legend-title">Legend</div>
              <div className="legend-item">
                <div className="legend-color male"></div>
                <span>Male</span>
              </div>
              <div className="legend-item">
                <div className="legend-color female"></div>
                <span>Female</span>
              </div>
              <div className="legend-item">
                <div className="legend-line spouse"></div>
                <span>Spouse</span>
              </div>
              <div className="legend-item">
                <div className="legend-line child"></div>
                <span>Child</span>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </div>
  )
}

export default TreeView
