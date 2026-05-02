 
import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  TextInput,
  Modal,
  ScrollView,
  StatusBar,
  Platform,
  Alert,
  Animated,
  Dimensions,
} from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import {
  Provider as PaperProvider,
  MD3DarkTheme,
  ActivityIndicator,
  Snackbar,
} from "react-native-paper";
import {
  collection,
  addDoc,
  getDocs,
  doc,
  updateDoc,
  deleteDoc,
  query,
  orderBy,
  onSnapshot,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "./firebase/firebaseConfig";
 






const { width } = Dimensions.get("window");

const COLORS = {
  bg: "#0D0D0F",
  surface: "#16161A",
  card: "#1E1E24",
  border: "#2A2A35",
  text: "#EAEAF0",
  muted: "#6B6B80",
  accent: "#7C6AF7",
  accentLight: "#A89AF8",
  danger: "#F76A6A",
  success: "#5ECA89",
};

const CATEGORIES = [
  { id: "all", label: "All", icon: "⊞", color: COLORS.accent },
  { id: "work", label: "Work", icon: "💼", color: "#7C6AF7" },
  { id: "health", label: "Health", icon: "🏃", color: "#5ECA89" },
  { id: "personal", label: "Personal", icon: "🌙", color: "#F7A26A" },
  { id: "learning", label: "Learning", icon: "📚", color: "#6AB8F7" },
  { id: "finance", label: "Finance", icon: "💰", color: "#F7D96A" },
];




const PRIORITIES = [
  { id: "low", label: "Low", color: "#5ECA89" },
  { id: "medium", label: "Medium", color: "#F7D96A" },
  { id: "high", label: "High", color: "#F76A6A" },
];




const catColor = (id) =>
  CATEGORIES.find((c) => c.id === id)?.color ?? COLORS.accent;
const catIcon = (id) => CATEGORIES.find((c) => c.id === id)?.icon ?? "📌";
const priColor = (id) =>
  PRIORITIES.find((p) => p.id === id)?.color ?? COLORS.muted;






const theme = {
  ...MD3DarkTheme,
  colors: { ...MD3DarkTheme.colors, primary: COLORS.accent },
};




const emptyForm = () => ({
  title: "",
  description: "",
  category: "work",
  priority: "medium",
  dueDate: "",
});




export default function App() {

  
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState("all");
  const [modalVisible, setModalVisible] = useState(false);
  const [editingTask, setEditingTask] = useState(null); // null = create mode
  const [form, setForm] = useState(emptyForm());
  const [saving, setSaving] = useState(false);
  const [snack, setSnack] = useState({ visible: false, msg: "" });

  

  useEffect(() => {
    const q = query(collection(db, "tasks"), orderBy("createdAt", "desc"));

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const fetched = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
        setTasks(fetched);
        setLoading(false);
      },
      (err) => {
        console.error("Firestore error:", err);
        showSnack("Failed to load tasks.");
        setLoading(false);
      },
    );

    return () => unsubscribe();
    
  }, []);


  const showSnack = (msg) => setSnack({ visible: true, msg });


  
  const filtered =
    activeCategory === "all"
      ? tasks
      : tasks.filter((t) => t.category === activeCategory);


  const totalTasks = tasks.length;
  const completedTasks = tasks.filter((t) => t.completed).length;
  const todayTasks = tasks.filter((t) => {
    if (!t.dueDate) return false;
    const today = new Date().toISOString().slice(0, 10);
    return t.dueDate === today;
  }).length;

  
  
  

  // CREATE
  const handleCreate = async () => {
    if (!form.title.trim()) {
      showSnack("Please enter a task title.");
      return;
    }
    setSaving(true);
    try {
      await addDoc(collection(db, "tasks"), {
        ...form,
        title: form.title.trim(),
        completed: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      closeModal();
      showSnack("Task created ✓");
    } catch (e) {
      console.error(e);
      showSnack("Error creating task.");
    } finally {
      setSaving(false);
    }
  };




  // UPDATE  (full edit)
  const handleUpdate = async () => {
    if (!form.title.trim()) {
      showSnack("Please enter a task title.");
      return;
    }
    setSaving(true);
    try {
      const ref = doc(db, "tasks", editingTask.id);
      await updateDoc(ref, {
        ...form,
        title: form.title.trim(),
        updatedAt: serverTimestamp(),
      });
      closeModal();
      showSnack("Task updated ✓");
    } catch (e) {
      console.error(e);
      showSnack("Error updating task.");
    } finally {
      setSaving(false);
    }
  };




  // TOGGLE COMPLETE  (partial update)
  const toggleComplete = async (task) => {
    try {
      const ref = doc(db, "tasks", task.id);
      await updateDoc(ref, {
        completed: !task.completed,
        updatedAt: serverTimestamp(),
      });
    } catch (e) {
      console.error(e);
      showSnack("Error updating task.");
    }
  };




  // DELETE
  const handleDelete = (task) => {
    Alert.alert(
      "Delete Task",
      `Remove "${task.title}"? This cannot be undone.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              await deleteDoc(doc(db, "tasks", task.id));
              showSnack("Task deleted.");
            } catch (e) {
              console.error(e);
              showSnack("Error deleting task.");
            }
          },
        },
      ],
    );
  };





  //  modal
  const openCreate = () => {
    setEditingTask(null);
    setForm(emptyForm());
    setModalVisible(true);
  };

  const openEdit = (task) => {
    setEditingTask(task);
    setForm({
      title: task.title ?? "",
      description: task.description ?? "",
      category: task.category ?? "work",
      priority: task.priority ?? "medium",
      dueDate: task.dueDate ?? "",
    });
    setModalVisible(true);
  };

  const closeModal = () => {
    setModalVisible(false);
    setEditingTask(null);
    setForm(emptyForm());
  };

  

  //helper
  const renderHeader = () => (
    <View style={styles.header}>


      <View style={styles.headerTop}>
        <View>
          <Text style={styles.headerGreeting}>Good day 👋</Text>
          <Text style={styles.headerTitle}>Focus Board</Text>
        </View>
        <TouchableOpacity style={styles.addBtn} onPress={openCreate}>
          <Text style={styles.addBtnText}>＋</Text>
        </TouchableOpacity>
      </View>



      <View style={styles.statsRow}>
        <StatCard label="Total" value={totalTasks} color={COLORS.accentLight} />
        <StatCard label="Done" value={completedTasks} color={COLORS.success} />
        <StatCard label="Due Today" value={todayTasks} color={COLORS.danger} />
      </View>
    </View>
  );


  const renderCategoryTabs = () => (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.tabs}
    >
      {CATEGORIES.map((cat) => {
        const active = activeCategory === cat.id;
        return (
          <TouchableOpacity
            key={cat.id}
            style={[
              styles.tab,
              active && {
                backgroundColor: cat.color + "22",
                borderColor: cat.color,
              },
            ]}
            onPress={() => setActiveCategory(cat.id)}
          >
            <Text style={styles.tabIcon}>{cat.icon}</Text>
            <Text style={[styles.tabLabel, active && { color: cat.color }]}>
              {cat.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );

  const renderTask = ({ item }) => (
    <TaskCard
      task={item}
      onToggle={() => toggleComplete(item)}
      onEdit={() => openEdit(item)}
      onDelete={() => handleDelete(item)}
    />
  );

  const renderEmpty = () => (
    <View style={styles.emptyWrap}>
      <Text style={styles.emptyIcon}>🎯</Text>
      <Text style={styles.emptyTitle}>No tasks here</Text>
      <Text style={styles.emptySubtitle}>Tap ＋ to add your first task</Text>
    </View>
  );


  

  //main return
  return (
    <PaperProvider theme={theme}>
      <SafeAreaProvider>
        <SafeAreaView style={styles.root}>
          <StatusBar barStyle="light-content" backgroundColor={COLORS.bg} />

          {loading ? (
            <View style={styles.loadingWrap}>
              <ActivityIndicator size="large" color={COLORS.accent} />
              <Text style={styles.loadingText}>Loading tasks…</Text>
            </View>
          ) : (
            <FlatList
              data={filtered}
              keyExtractor={(item) => item.id}
              renderItem={renderTask}
              ListHeaderComponent={
                <>
                  {renderHeader()}
                  {renderCategoryTabs()}
                  <Text style={styles.sectionLabel}>
                    {activeCategory === "all"
                      ? "All Tasks"
                      : CATEGORIES.find((c) => c.id === activeCategory)?.label +
                        " Tasks"}
                    {"  "}
                    <Text style={styles.sectionCount}>({filtered.length})</Text>
                  </Text>
                </>
              }
              ListEmptyComponent={renderEmpty}
              contentContainerStyle={styles.list}
              showsVerticalScrollIndicator={false}
            />
          )}
 

          <TaskModal
            visible={modalVisible}
            onClose={closeModal}
            form={form}
            setForm={setForm}
            onSubmit={editingTask ? handleUpdate : handleCreate}
            isEdit={!!editingTask}
            saving={saving}
          />

          
          <Snackbar
            visible={snack.visible}
            onDismiss={() => setSnack({ ...snack, visible: false })}
            duration={2500}
            style={styles.snackbar}
            wrapperStyle={{ bottom: 20 }}
          >
            <Text style={{ color: COLORS.text }}>{snack.msg}</Text>
          </Snackbar>
        </SafeAreaView>
      </SafeAreaProvider>
    </PaperProvider>
  );
}




//statcard
function StatCard({ label, value, color }) {
  return (
    <View style={[styles.statCard, { borderTopColor: color }]}>
      <Text style={[styles.statValue, { color }]}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

//task card
function TaskCard({ task, onToggle, onEdit, onDelete }) {
  const cc = catColor(task.category);
  const pc = priColor(task.priority);

  return (
    <View style={[styles.taskCard, task.completed && styles.taskCardDone]}>
      
      <View style={[styles.taskAccent, { backgroundColor: cc }]} />

       
      <TouchableOpacity style={styles.checkbox} onPress={onToggle}>
        <View
          style={[
            styles.checkboxInner,
            task.completed && {
              backgroundColor: COLORS.success,
              borderColor: COLORS.success,
            },
          ]}
        >
          {task.completed && <Text style={styles.checkmark}>✓</Text>}
        </View>
      </TouchableOpacity>

       
      <View style={styles.taskContent}>
        <View style={styles.taskTopRow}>
          <Text style={styles.taskCatIcon}>{catIcon(task.category)}</Text>
          <Text
            style={[
              styles.taskPriority,
              { color: pc, borderColor: pc + "55", backgroundColor: pc + "15" },
            ]}
          >
            {task.priority?.toUpperCase()}
          </Text>
        </View>

        <Text
          style={[styles.taskTitle, task.completed && styles.taskTitleDone]}
          numberOfLines={2}
        >
          {task.title}
        </Text>

        {!!task.description && (
          <Text style={styles.taskDesc} numberOfLines={1}>
            {task.description}
          </Text>
        )}

        {!!task.dueDate && (
          <Text style={styles.taskDue}>📅 {task.dueDate}</Text>
        )}
      </View>

      
      <View style={styles.taskActions}>
        <TouchableOpacity style={styles.actionBtn} onPress={onEdit}>
          <Text style={styles.actionEdit}>✎</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.actionBtn} onPress={onDelete}>
          <Text style={styles.actionDelete}>✕</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

 

//modal
function TaskModal({
  visible,
  onClose,
  form,
  setForm,
  onSubmit,
  isEdit,
  saving,
}) {
  const update = (field, val) => setForm((prev) => ({ ...prev, [field]: val }));

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalSheet}>
 
          <View style={styles.sheetHandle} />
 
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>
              {isEdit ? "Edit Task" : "New Task"}
            </Text>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Text style={styles.closeBtnText}>✕</Text>
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
     
            <Text style={styles.inputLabel}>Task Title *</Text>
            <TextInput
              style={styles.input}
              placeholder="What do you need to do?"
              placeholderTextColor={COLORS.muted}
              value={form.title}
              onChangeText={(v) => update("title", v)}
              maxLength={100}
            />
 
            <Text style={styles.inputLabel}>Description</Text>
            <TextInput
              style={[styles.input, styles.inputMulti]}
              placeholder="Add details (optional)"
              placeholderTextColor={COLORS.muted}
              value={form.description}
              onChangeText={(v) => update("description", v)}
              multiline
              numberOfLines={3}
              maxLength={300}
            />
 
            <Text style={styles.inputLabel}>Due Date (YYYY-MM-DD)</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. 2025-12-31"
              placeholderTextColor={COLORS.muted}
              value={form.dueDate}
              onChangeText={(v) => update("dueDate", v)}
              keyboardType="numeric"
              maxLength={10}
            />
 
            <Text style={styles.inputLabel}>Category</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.chipRow}
            >
              {CATEGORIES.filter((c) => c.id !== "all").map((cat) => {
                const active = form.category === cat.id;
                return (
                  <TouchableOpacity
                    key={cat.id}
                    style={[
                      styles.chip,
                      active && {
                        backgroundColor: cat.color + "30",
                        borderColor: cat.color,
                      },
                    ]}
                    onPress={() => update("category", cat.id)}
                  >
                    <Text style={styles.chipIcon}>{cat.icon}</Text>
                    <Text
                      style={[styles.chipLabel, active && { color: cat.color }]}
                    >
                      {cat.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            {/* Priority */}
            <Text style={styles.inputLabel}>Priority</Text>
            <View style={styles.chipRow}>
              {PRIORITIES.map((p) => {
                const active = form.priority === p.id;
                return (
                  <TouchableOpacity
                    key={p.id}
                    style={[
                      styles.chip,
                      active && {
                        backgroundColor: p.color + "30",
                        borderColor: p.color,
                      },
                    ]}
                    onPress={() => update("priority", p.id)}
                  >
                    <Text
                      style={[styles.chipLabel, active && { color: p.color }]}
                    >
                      {p.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Submit */}
            <TouchableOpacity
              style={[styles.submitBtn, saving && { opacity: 0.6 }]}
              onPress={onSubmit}
              disabled={saving}
            >
              {saving ? (
                <ActivityIndicator color="#fff" size="small" />
              ) : (
                <Text style={styles.submitText}>
                  {isEdit ? "Save Changes" : "Create Task"}
                </Text>
              )}
            </TouchableOpacity>

            <View style={{ height: 30 }} />
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}


// stylesheet / design
const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bg },

  
  loadingWrap: { 
    flex: 1, 
    justifyContent: "center", 
    alignItems: "center" 
  },
  loadingText: { 
    color: COLORS.muted, 
    marginTop: 12, 
    fontSize: 14 
  },

  

  list: { 
    paddingBottom: 100 
  },

  


  header: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 12,
  },
  headerTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
  },
  headerGreeting: { 
    color: COLORS.muted, 
    fontSize: 13, 
    marginBottom: 2 
  },
  headerTitle: {
    color: COLORS.text,
    fontSize: 28,
    fontWeight: "800",
    letterSpacing: -0.5,
  },
  addBtn: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: COLORS.accent,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: COLORS.accent,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 6,
  },
  addBtnText: { 
    color: "#fff", 
    fontSize: 24, 
    lineHeight: 28 
  },

  

  statsRow: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 4,
  },
  statCard: {
    flex: 1,
    backgroundColor: COLORS.card,
    borderRadius: 12,
    padding: 14,
    borderTopWidth: 3,
    borderTopColor: COLORS.accent,
  },
  statValue: { 
    fontSize: 22, 
    fontWeight: "800",
    marginBottom: 2 
  },
  statLabel: {
    color: COLORS.muted,
    fontSize: 11,
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },

  



  tabs: { 
    paddingHorizontal: 16, 
    paddingVertical: 14, 
    gap: 8 
  },
  tab: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  tabIcon: { 
    fontSize: 14 
  },
  tabLabel: { 
    color: COLORS.muted, 
    fontSize: 13, 
    fontWeight: "600" 
  },

  


  sectionLabel: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: "700",
    paddingHorizontal: 20,
    paddingBottom: 10,
    paddingTop: 4,
  },
  sectionCount: { 
    color: COLORS.muted, 
    fontWeight: "400" 
  },


  

  taskCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.card,
    marginHorizontal: 16,
    marginBottom: 10,
    borderRadius: 14,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  taskCardDone: { 
    opacity: 0.55 
  },
  taskAccent: {
    width: 4, 
    alignSelf: "stretch" 
  },
  checkbox: { 
    padding: 14 
  },
  checkboxInner: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: COLORS.border,
    justifyContent: "center",
    alignItems: "center",
  },
  checkmark: { 
    color: "#fff", 
    fontSize: 12, 
    fontWeight: "800" 
  },
  taskContent: { 
    flex: 1, 
    paddingVertical: 12, 
    paddingRight: 4 
  },
  taskTopRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 4,
  },
  taskCatIcon: { 
    fontSize: 13 
  },
  taskPriority: {
    fontSize: 9,
    fontWeight: "700",
    letterSpacing: 0.8,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 10,
    borderWidth: 1,
    overflow: "hidden",
  },
  taskTitle: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: "600",
    lineHeight: 20,
  },
  taskTitleDone: { 
    textDecorationLine: 
    "line-through", 
    color: COLORS.muted 
  },
  taskDesc: { 
    color: COLORS.muted, 
    fontSize: 12, 
    marginTop: 3 
  },
  taskDue: { 
    color: COLORS.muted, 
    fontSize: 11, 
    marginTop: 5 
  },
  taskActions: { 
    flexDirection: "column", 
    paddingRight: 8, 
    gap: 4 },
  actionBtn: { 
    padding: 8 
  },
  actionEdit: { 
    color: COLORS.accentLight, 
    fontSize: 16 },
  actionDelete: { 
    color: COLORS.danger, 
    fontSize: 14, 
    fontWeight: "700" 
  },

  


  emptyWrap: { 
    alignItems: "center",
    paddingTop: 60 
  },
  emptyIcon: { 
    fontSize: 52, 
    marginBottom: 14 
  },
  emptyTitle: { 
    color: COLORS.text, 
    fontSize: 18, 
    fontWeight: "700" },
  emptySubtitle: { 
    color: COLORS.muted, 
    fontSize: 13, marginTop: 6 
  },

  



  modalOverlay: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(0,0,0,0.75)",
  },
  modalSheet: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingBottom: Platform.OS === "ios" ? 34 : 20,
    maxHeight: "92%",
  },
  sheetHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: COLORS.border,
    alignSelf: "center",
    marginTop: 12,
    marginBottom: 16,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
  },
  modalTitle: { 
    color: COLORS.text, 
    fontSize: 20, 
    fontWeight: "800" 
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.card,
    justifyContent: "center",
    alignItems: "center",
  },
  closeBtnText: { 
    color: COLORS.muted, 
    fontSize: 14, 
    fontWeight: "700"
  },

  



  inputLabel: {
    color: COLORS.muted,
    fontSize: 12,
    fontWeight: "600",
    letterSpacing: 0.8,
    textTransform: "uppercase",
    marginBottom: 6,
    marginTop: 16,
  },
  input: {
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: COLORS.text,
    fontSize: 15,
  },
  inputMulti: { 
    height: 90, 
    textAlignVertical: "top" 
  },

  


  chipRow: { 
    flexDirection: "row", 
    flexWrap: "wrap", 
    gap: 8, 
    marginTop: 2 
  },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.card,
    marginRight: 6,
    marginBottom: 6,
  },
  chipIcon: { 
    fontSize: 13 
  },
  chipLabel: { 
    color: COLORS.muted, 
    fontSize: 13, 
    fontWeight: "600" 
  },


  


  submitBtn: {
    backgroundColor: COLORS.accent,
    borderRadius: 14,
    paddingVertical: 15,
    alignItems: "center",
    marginTop: 28,
    shadowColor: COLORS.accent,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 6,
  },
  submitText: { 
    color: "#fff", 
    fontSize: 16, 
    fontWeight: "700" 
  },


  

  snackbar: { 
    backgroundColor: COLORS.card, 
    borderRadius: 12 },
});
