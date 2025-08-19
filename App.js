import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Animated,
  ActivityIndicator,
  Modal,
} from "react-native";
import firestore from "@react-native-firebase/firestore";

export default function App() {
  const [todos, setTodos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [todo, setTodo] = useState("");
  const [editingTodo, setEditingTodo] = useState(null);
  const [editText, setEditText] = useState("");

  useEffect(() => {
    fetchTodos();
  }, []);

  const fetchTodos = async () => {
    try {
      const snapshot = await firestore().collection("allTodos").get();
      const list = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
      const animatedList = list.map((t) => ({
        ...t,
        animatedValue: new Animated.Value(1),
        completed: t.completed || false,
      }));
      setTodos(animatedList);
    } catch (error) {
      console.log("Error fetching todos:", error);
    } finally {
      setLoading(false);
    }
  };

  const addTodo = async () => {
    if (!todo.trim()) return;
    try {
      const docRef = await firestore().collection("allTodos").add({ 
        todo, completed: false 
      });
      const animatedValue = new Animated.Value(0);
      const newTodo = { id: docRef.id, todo, animatedValue, completed: false };
      setTodos((prev) => [...prev, newTodo]);
      setTodo("");

      Animated.timing(animatedValue, {
        toValue: 1,
        duration: 400,
        useNativeDriver: true,
      }).start();
    } catch (error) {
      console.log("Error adding todo:", error);
    }
  };

  const deleteTodo = async (id) => {
    try {
      const todoToDelete = todos.find((t) => t.id === id);
      if (!todoToDelete) return;

      Animated.timing(todoToDelete.animatedValue, {
        toValue: 0,
        duration: 400,
        useNativeDriver: true,
      }).start(() => {
        setTodos((prev) => prev.filter((t) => t.id !== id));
      });

      await firestore().collection("allTodos").doc(id).delete();
    } catch (error) {
      console.log("Error deleting todo:", error);
    }
  };

  const toggleComplete = async (id) => {
    const todoToToggle = todos.find((t) => t.id === id);
    if (!todoToToggle) return;
    const newStatus = !todoToToggle.completed;

    try {
      await firestore().collection("allTodos").doc(id).update({ completed: newStatus });
      setTodos((prev) =>
        prev.map((t) =>
          t.id === id ? { ...t, completed: newStatus } : t
        )
      );
    } catch (error) {
      console.log("Error toggling todo:", error);
    }
  };

  const openEditModal = (todoObj) => {
    setEditingTodo(todoObj);
    setEditText(todoObj.todo);
  };

  const saveEdit = async () => {
    if (!editText.trim()) return;
    try {
      await firestore().collection("allTodos").doc(editingTodo.id).update({ todo: editText });
      setTodos((prev) =>
        prev.map((t) =>
          t.id === editingTodo.id ? { ...t, todo: editText } : t
        )
      );
      setEditingTodo(null);
      setEditText("");
    } catch (error) {
      console.log("Error updating todo:", error);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.header}>📝 Todo List</Text>

      {/* Input Section */}
      <View style={styles.inputContainer}>
        <TextInput
          style={styles.input}
          placeholder="Enter todo..."
          value={todo}
          onChangeText={setTodo}
          placeholderTextColor={"gray"}
        />
        <TouchableOpacity style={styles.addButton} onPress={addTodo}>
          <Text style={styles.addButtonText}>＋</Text>
        </TouchableOpacity>
      </View>

      {/* Todos Section */}
      <ScrollView style={{ flex: 1 }}>
        {loading ? (
          <ActivityIndicator size="large" color="#6C63FF" style={{ marginTop: 50 }} />
        ) : todos.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyIcon}>📝</Text>
            <Text style={styles.emptyText}>No todos found!</Text>
            <Text style={styles.emptySubText}>Add your first todo and get started</Text>
          </View>
        ) : (
          todos.map(({ id, todo, animatedValue, completed }) => {
            const translateY = animatedValue
              ? animatedValue.interpolate({
                  inputRange: [0, 1],
                  outputRange: [20, 0],
                })
              : 0;

            return (
              <Animated.View
                key={id}
                style={[
                  styles.todoItem,
                  animatedValue && {
                    opacity: animatedValue,
                    transform: [{ translateY }],
                  },
                ]}
              >
                {/* Checkbox */}
                <TouchableOpacity
                  style={styles.checkbox}
                  onPress={() => toggleComplete(id)}
                >
                  <Text style={{ color: completed ? "#fff" : "#6C63FF" }}>
                    {completed ? "✔️" : ""}
                  </Text>
                </TouchableOpacity>

                <View style={{ flex: 1 }}>
                  <Text
                    style={[
                      styles.todoName,
                      completed && { textDecorationLine: "line-through", color: "#999" },
                    ]}
                  >
                    {todo}
                  </Text>
                </View>

                {/* Edit Button */}
                <TouchableOpacity
                  style={styles.editButton}
                  onPress={() => openEditModal({ id, todo })}
                >
                  <Text style={styles.editText}>✎</Text>
                </TouchableOpacity>

                {/* Delete Button */}
                <TouchableOpacity
                  style={styles.deleteButton}
                  onPress={() => deleteTodo(id)}
                >
                  <Text style={styles.deleteText}>✕</Text>
                </TouchableOpacity>
              </Animated.View>
            );
          })
        )}
      </ScrollView>

      {/* Edit Modal */}
      <Modal
        transparent
        animationType="slide"
        visible={!!editingTodo}
        onRequestClose={() => setEditingTodo(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <Text style={styles.modalTitle}>Edit Todo</Text>
            <TextInput
              style={styles.modalInput}
              value={editText}
              onChangeText={setEditText}
              placeholder="Edit your todo..."
            />
            <View style={styles.modalButtons}>
              <TouchableOpacity style={styles.modalSave} onPress={saveEdit}>
                <Text style={styles.modalSaveText}>Save</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.modalCancel} onPress={() => setEditingTodo(null)}>
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F5F7FA", paddingHorizontal: 20, paddingTop: 50 },
  
  // Styled header
  header: {
    fontSize: 36,
    fontWeight: "800",
    textAlign: "center",
    marginBottom: 25,
    color: "#6C63FF",
    letterSpacing: 1,
    textShadowColor: "rgba(0,0,0,0.2)",
    textShadowOffset: { width: 0, height: 3 },
    textShadowRadius: 6,
  },

  inputContainer: { flexDirection: "row", alignItems: "center", marginBottom: 20, backgroundColor: "#fff", paddingHorizontal: 15, borderRadius: 15, shadowColor: "#000", shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.1, shadowRadius: 4, elevation: 3 },
  input: { flex: 1, padding: 14, fontSize: 16, color: "#333" },
  addButton: { marginLeft: 10, backgroundColor: "#6C63FF", padding: 16, borderRadius: 50, alignItems: "center", justifyContent: "center", shadowColor: "#6C63FF", shadowOffset: { width: 0, height: 5 }, shadowOpacity: 0.3, shadowRadius: 6, elevation: 5 },
  addButtonText: { color: "#fff", fontSize: 24, fontWeight: "bold" },
  todoItem: { flexDirection: "row", alignItems: "center", backgroundColor: "#fff", padding: 18, marginBottom: 15, borderRadius: 15, shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 5, elevation: 2 },
  checkbox: { width: 24, height: 24, borderRadius: 5, borderWidth: 2, borderColor: "#6C63FF", alignItems: "center", justifyContent: "center", marginRight: 12, backgroundColor: "transparent" },
  todoName: { flex: 1, fontSize: 18, fontWeight: "600", color: "#2D3142", marginTop: 10 },
  editButton: { marginRight: 10, backgroundColor: "#FFD93D", padding: 12, borderRadius: 50, shadowColor: "#FFD93D", shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.3, shadowRadius: 5, elevation: 3 },
  editText: { color: "#333", fontSize: 16, fontWeight: "bold" },
  deleteButton: { backgroundColor: "#FF6B6B", padding: 12, borderRadius: 50, shadowColor: "#FF6B6B", shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.3, shadowRadius: 5, elevation: 5 },
  deleteText: { color: "#fff", fontSize: 16, fontWeight: "bold" },
  emptyContainer: { flex: 1, justifyContent: "center", alignItems: "center", marginTop: 50 },
  emptyIcon: { fontSize: 60, marginBottom: 15 },
  emptyText: { fontSize: 22, fontWeight: "600", color: "#6C63FF", marginBottom: 5 },
  emptySubText: { fontSize: 16, color: "#999", textAlign: "center", paddingHorizontal: 20 },

  // Modal styles
  modalOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.5)", justifyContent: "center", alignItems: "center" },
  modalContainer: { width: "85%", backgroundColor: "#fff", borderRadius: 20, padding: 20 },
  modalTitle: { fontSize: 20, fontWeight: "700", marginBottom: 15, color: "#2D3142" },
  modalInput: { borderWidth: 1, borderColor: "#ccc", borderRadius: 10, padding: 12, fontSize: 16, marginBottom: 20 },
  modalButtons: { flexDirection: "row", justifyContent: "space-between" },
  modalSave: { backgroundColor: "#6C63FF", padding: 12, borderRadius: 10, flex: 1, marginRight: 10, alignItems: "center" },
  modalSaveText: { color: "#fff", fontWeight: "bold" },
  modalCancel: { backgroundColor: "#FF6B6B", padding: 12, borderRadius: 10, flex: 1, alignItems: "center" },
  modalCancelText: { color: "#fff", fontWeight: "bold" },
});
