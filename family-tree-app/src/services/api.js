// API service for communicating with the backend

const API_URL = 'http://localhost:5000/api';

// Fetch all trees
export const fetchTrees = async () => {
  try {
    // Simulate API call with a delay
    await new Promise((resolve) => setTimeout(resolve, 500))
    const response = await fetch(`${API_URL}/trees`);
    if (!response.ok) {
      throw new Error('Failed to fetch trees');
    }
    const data = await response.json();
    return data.data;
  } catch (error) {
    console.error('Error fetching trees:', error);
    throw error;
  }
};

// Fetch a single tree by ID
export const fetchTreeById = async (treeId) => {
  try {
    // Simulate API call with a delay
    await new Promise((resolve) => setTimeout(resolve, 500))
    const response = await fetch(`${API_URL}/trees/${treeId}`);
    if (!response.ok) {
      throw new Error('Failed to fetch tree');
    }
    const data = await response.json();
    return data.data;
  } catch (error) {
    console.error(`Error fetching tree ${treeId}:`, error);
    throw error;
  }
};

// Create a new tree
export const createTree = async (treeData) => {
  try {
    const response = await fetch(`${API_URL}/trees`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(treeData),
    });
    if (!response.ok) {
      throw new Error('Failed to create tree');
    }
    const data = await response.json();
    return data.data;
  } catch (error) {
    console.error('Error creating tree:', error);
    throw error;
  }
};

// Update a tree
export const updateTree = async (treeId, treeData) => {
  try {
    const response = await fetch(`${API_URL}/trees/${treeId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(treeData),
    });
    if (!response.ok) {
      throw new Error('Failed to update tree');
    }
    const data = await response.json();
    return data.data;
  } catch (error) {
    console.error(`Error updating tree ${treeId}:`, error);
    throw error;
  }
};

// Delete a tree
export const deleteTree = async (treeId) => {
  try {
    // Simulate API call with a delay
    await new Promise((resolve) => setTimeout(resolve, 500))
    const response = await fetch(`${API_URL}/trees/${treeId}`, {
      method: 'DELETE',
    });
    if (!response.ok) {
      throw new Error('Failed to delete tree');
    }
    return true;
  } catch (error) {
    console.error(`Error deleting tree ${treeId}:`, error);
    throw error;
  }
};

// Add a family member to a tree
export const addFamilyMember = async (treeId, updatedTreeData, memberCount) => {
  try {
    // Calculate the actual member count from the tree data to ensure accuracy
    const extractMembers = (node, members = []) => {
      if (!node) return members;
      members.push({ name: node.name });
      // Handle multiple spouses
      if (node.spouses && node.spouses.length > 0) {
        node.spouses.forEach(spouse => {
          members.push({ name: spouse.name });
        });
      }
      if (node.children && node.children.length > 0) {
        node.children.forEach(child => extractMembers(child, members));
      }
      return members;
    };
    
    // Get the actual count from the tree data
    const actualMemberCount = extractMembers(updatedTreeData).length;
    
    const response = await fetch(`${API_URL}/trees/${treeId}/members`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        treeData: updatedTreeData,
        memberCount: actualMemberCount // Use the calculated count
      }),
    });
    if (!response.ok) {
      throw new Error('Failed to add family member');
    }
    const data = await response.json();
    return data.data;
  } catch (error) {
    console.error(`Error adding family member to tree ${treeId}:`, error);
    throw error;
  }
};

// Update a family member in a tree
export const updateFamilyMember = async (treeId, memberName, updatedTreeData) => {
  try {
    const response = await fetch(`${API_URL}/trees/${treeId}/members/${encodeURIComponent(memberName)}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        treeData: updatedTreeData
      }),
    });
    if (!response.ok) {
      throw new Error('Failed to update family member');
    }
    const data = await response.json();
    return data.data;
  } catch (error) {
    console.error(`Error updating family member in tree ${treeId}:`, error);
    throw error;
  }
};