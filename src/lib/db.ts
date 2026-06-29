import { 
  doc, 
  setDoc, 
  getDoc, 
  collection, 
  onSnapshot, 
  query, 
  where, 
  orderBy, 
  deleteDoc, 
  updateDoc,
  addDoc
} from 'firebase/firestore';
import { db, auth } from './firebase';
import { UserProfile, Task, DigitalNote, StudyRoomSession } from '../types';

// ==========================================
// FIRESTORE ERROR HANDLING SPEC
// ==========================================
export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  }
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const currentUser = auth?.currentUser;
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: currentUser?.uid || null,
      email: currentUser?.email || null,
      emailVerified: currentUser?.emailVerified || null,
      isAnonymous: currentUser?.isAnonymous || null,
      tenantId: currentUser?.tenantId || null,
      providerInfo: currentUser?.providerData?.map(provider => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Detect if Firebase Firestore is available
const isDbAvailable = () => {
  return !!db;
};

// ==========================================
// 1. USER PROFILE SYNC
// ==========================================
export const syncUserProfile = (
  userId: string, 
  onUpdate: (profile: UserProfile) => void,
  fallbackProfile: UserProfile
) => {
  if (!isDbAvailable() || !userId) {
    // Guest or no DB: trigger with localStorage state
    const saved = localStorage.getItem('momentum-profile');
    if (saved) {
      try {
        onUpdate(JSON.parse(saved));
      } catch (e) {
        onUpdate(fallbackProfile);
      }
    } else {
      onUpdate(fallbackProfile);
    }
    return () => {};
  }

  const profileRef = doc(db, 'profiles', userId);
  return onSnapshot(profileRef, (snapshot) => {
    if (snapshot.exists()) {
      onUpdate(snapshot.data() as UserProfile);
    } else {
      // Create profile document if it doesn't exist
      setDoc(profileRef, fallbackProfile).catch((err) => {
        handleFirestoreError(err, OperationType.CREATE, `profiles/${userId}`);
      });
      onUpdate(fallbackProfile);
    }
  }, (error) => {
    console.error("Firestore user profile sync failed, falling back to local:", error);
    const saved = localStorage.getItem('momentum-profile');
    if (saved) {
      try {
        onUpdate(JSON.parse(saved));
      } catch (e) {}
    }
    handleFirestoreError(error, OperationType.GET, `profiles/${userId}`);
  });
};

export const saveUserProfile = async (userId: string, profile: UserProfile) => {
  localStorage.setItem('momentum-profile', JSON.stringify(profile));
  if (!isDbAvailable() || !userId) return;

  try {
    const profileRef = doc(db, 'profiles', userId);
    await setDoc(profileRef, profile, { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `profiles/${userId}`);
  }
};

// ==========================================
// 2. TASKS SYNC
// ==========================================
export const syncTasks = (
  userId: string, 
  onUpdate: (tasks: Task[]) => void,
  fallbackTasks: Task[]
) => {
  if (!isDbAvailable() || !userId) {
    const saved = localStorage.getItem('momentum-tasks');
    if (saved) {
      try {
        onUpdate(JSON.parse(saved));
      } catch (e) {
        onUpdate(fallbackTasks);
      }
    } else {
      onUpdate(fallbackTasks);
    }
    return () => {};
  }

  const tasksRef = collection(db, 'users', userId, 'tasks');
  const q = query(tasksRef);

  return onSnapshot(q, (snapshot) => {
    const tasks: Task[] = [];
    snapshot.forEach((docSnap) => {
      tasks.push({ id: docSnap.id, ...docSnap.data() } as Task);
    });

    if (tasks.length === 0 && snapshot.metadata.fromCache === false) {
      // Seed initial tasks if remote is completely empty and it is a fresh live load
      fallbackTasks.forEach(async (task) => {
        const { id, ...taskData } = task;
        try {
          await setDoc(doc(db, 'users', userId, 'tasks', id), taskData);
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `users/${userId}/tasks/${id}`);
        }
      });
      onUpdate(fallbackTasks);
    } else {
      onUpdate(tasks);
    }
  }, (error) => {
    console.error("Firestore tasks sync failed, falling back to local:", error);
    const saved = localStorage.getItem('momentum-tasks');
    if (saved) {
      try {
        onUpdate(JSON.parse(saved));
      } catch (e) {}
    }
    handleFirestoreError(error, OperationType.LIST, `users/${userId}/tasks`);
  });
};

export const saveTask = async (userId: string, task: Task) => {
  if (!isDbAvailable() || !userId) return;

  const { id, ...taskData } = task;
  try {
    await setDoc(doc(db, 'users', userId, 'tasks', id), taskData, { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${userId}/tasks/${id}`);
  }
};

export const deleteTaskFromDb = async (userId: string, taskId: string) => {
  if (!isDbAvailable() || !userId) return;

  try {
    await deleteDoc(doc(db, 'users', userId, 'tasks', taskId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `users/${userId}/tasks/${taskId}`);
  }
};

// ==========================================
// 3. DIGITAL NOTES SYNC
// ==========================================
export const syncNotes = (
  userId: string,
  onUpdate: (notes: DigitalNote[]) => void,
  fallbackNotes: DigitalNote[]
) => {
  if (!isDbAvailable() || !userId) {
    const saved = localStorage.getItem('momentum-digital-notes');
    if (saved) {
      try {
        onUpdate(JSON.parse(saved));
      } catch (e) {
        onUpdate(fallbackNotes);
      }
    } else {
      onUpdate(fallbackNotes);
    }
    return () => {};
  }

  const notesRef = collection(db, 'users', userId, 'notes');
  return onSnapshot(notesRef, (snapshot) => {
    const notes: DigitalNote[] = [];
    snapshot.forEach((docSnap) => {
      notes.push({ id: docSnap.id, ...docSnap.data() } as DigitalNote);
    });

    if (notes.length === 0 && snapshot.metadata.fromCache === false) {
      // Seed fallback notes
      fallbackNotes.forEach(async (note) => {
        const { id, ...noteData } = note;
        try {
          await setDoc(doc(db, 'users', userId, 'notes', id), noteData);
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `users/${userId}/notes/${id}`);
        }
      });
      onUpdate(fallbackNotes);
    } else {
      onUpdate(notes);
    }
  }, (error) => {
    console.error("Firestore notes sync failed, falling back to local:", error);
    const saved = localStorage.getItem('momentum-digital-notes');
    if (saved) {
      try {
        onUpdate(JSON.parse(saved));
      } catch (e) {}
    }
    handleFirestoreError(error, OperationType.LIST, `users/${userId}/notes`);
  });
};

export const saveNoteToDb = async (userId: string, note: DigitalNote) => {
  if (!isDbAvailable() || !userId) return;

  const { id, ...noteData } = note;
  try {
    await setDoc(doc(db, 'users', userId, 'notes', id), noteData, { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${userId}/notes/${id}`);
  }
};

export const deleteNoteFromDb = async (userId: string, noteId: string) => {
  if (!isDbAvailable() || !userId) return;

  try {
    await deleteDoc(doc(db, 'users', userId, 'notes', noteId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `users/${userId}/notes/${noteId}`);
  }
};

// ==========================================
// 4. NOTEBOOKS SYNC
// ==========================================
export const syncNotebooks = (
  userId: string,
  onUpdate: (notebooks: string[]) => void,
  fallbackNotebooks: string[]
) => {
  if (!isDbAvailable() || !userId) {
    const saved = localStorage.getItem('momentum-notebooks');
    if (saved) {
      try {
        onUpdate(JSON.parse(saved));
      } catch (e) {
        onUpdate(fallbackNotebooks);
      }
    } else {
      onUpdate(fallbackNotebooks);
    }
    return () => {};
  }

  const notebookDocRef = doc(db, 'users', userId, 'preferences', 'notebooks');
  return onSnapshot(notebookDocRef, (snapshot) => {
    if (snapshot.exists() && snapshot.data().notebooks) {
      onUpdate(snapshot.data().notebooks as string[]);
    } else {
      setDoc(notebookDocRef, { notebooks: fallbackNotebooks }).catch((err) => {
        handleFirestoreError(err, OperationType.CREATE, `users/${userId}/preferences/notebooks`);
      });
      onUpdate(fallbackNotebooks);
    }
  }, (error) => {
    console.error("Firestore notebooks sync failed, falling back to local:", error);
    const saved = localStorage.getItem('momentum-notebooks');
    if (saved) {
      try {
        onUpdate(JSON.parse(saved));
      } catch (e) {}
    }
    handleFirestoreError(error, OperationType.GET, `users/${userId}/preferences/notebooks`);
  });
};

export const saveNotebooksToDb = async (userId: string, notebooks: string[]) => {
  localStorage.setItem('momentum-notebooks', JSON.stringify(notebooks));
  if (!isDbAvailable() || !userId) return;

  try {
    const notebookDocRef = doc(db, 'users', userId, 'preferences', 'notebooks');
    await setDoc(notebookDocRef, { notebooks });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${userId}/preferences/notebooks`);
  }
};

// ==========================================
// 5. STUDY ROOMS & COLLABORATION
// ==========================================
export const syncStudyRooms = (
  onUpdate: (rooms: StudyRoomSession[]) => void,
  fallbackRooms: StudyRoomSession[]
) => {
  if (!isDbAvailable()) {
    const saved = localStorage.getItem('momentum-study-rooms');
    if (saved) {
      try {
        onUpdate(JSON.parse(saved));
      } catch (e) {
        onUpdate(fallbackRooms);
      }
    } else {
      onUpdate(fallbackRooms);
    }
    return () => {};
  }

  const roomsRef = collection(db, 'studyRooms');
  return onSnapshot(roomsRef, (snapshot) => {
    const rooms: StudyRoomSession[] = [];
    snapshot.forEach((docSnap) => {
      rooms.push({ id: docSnap.id, ...docSnap.data() } as StudyRoomSession);
    });

    if (rooms.length === 0 && snapshot.metadata.fromCache === false) {
      // Seed default study rooms
      fallbackRooms.forEach(async (room) => {
        const { id, ...roomData } = room;
        try {
          await setDoc(doc(db, 'studyRooms', id), roomData);
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `studyRooms/${id}`);
        }
      });
      onUpdate(fallbackRooms);
    } else {
      onUpdate(rooms);
    }
  }, (error) => {
    console.error("Firestore study rooms sync failed, falling back to local:", error);
    const saved = localStorage.getItem('momentum-study-rooms');
    if (saved) {
      try {
        onUpdate(JSON.parse(saved));
      } catch (e) {}
    }
    handleFirestoreError(error, OperationType.LIST, 'studyRooms');
  });
};

export const saveStudyRoomToDb = async (room: StudyRoomSession) => {
  if (!isDbAvailable()) return;

  const { id, ...roomData } = room;
  try {
    await setDoc(doc(db, 'studyRooms', id), roomData, { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `studyRooms/${id}`);
  }
};

export const syncRoomChats = (
  roomId: string,
  onUpdate: (chats: any[]) => void,
  fallbackChats: any[]
) => {
  if (!isDbAvailable() || !roomId) {
    const saved = localStorage.getItem('momentum-study-room-chats');
    if (saved) {
      try {
        const chatsObj = JSON.parse(saved);
        onUpdate(chatsObj[roomId] || fallbackChats);
      } catch (e) {
        onUpdate(fallbackChats);
      }
    } else {
      onUpdate(fallbackChats);
    }
    return () => {};
  }

  const chatsRef = collection(db, 'studyRooms', roomId, 'chats');
  const q = query(chatsRef, orderBy('timestamp', 'asc'));

  return onSnapshot(q, (snapshot) => {
    const chats: any[] = [];
    snapshot.forEach((docSnap) => {
      chats.push({ id: docSnap.id, ...docSnap.data() });
    });
    onUpdate(chats);
  }, (error) => {
    console.error("Firestore room chats sync failed, falling back to local:", error);
    const saved = localStorage.getItem('momentum-study-room-chats');
    if (saved) {
      try {
        const chatsObj = JSON.parse(saved);
        onUpdate(chatsObj[roomId] || fallbackChats);
      } catch (e) {}
    }
    handleFirestoreError(error, OperationType.LIST, `studyRooms/${roomId}/chats`);
  });
};

export const addRoomChatToDb = async (roomId: string, chat: { sender: string, text: string, time: string, timestamp?: number }) => {
  if (!isDbAvailable() || !roomId) return;

  try {
    const chatsRef = collection(db, 'studyRooms', roomId, 'chats');
    await addDoc(chatsRef, {
      ...chat,
      timestamp: chat.timestamp || Date.now()
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `studyRooms/${roomId}/chats`);
  }
};

export const syncRoomNotes = (
  roomId: string,
  onUpdate: (notes: any[]) => void,
  fallbackNotes: any[]
) => {
  if (!isDbAvailable() || !roomId) {
    const saved = localStorage.getItem('momentum-study-room-notes');
    if (saved) {
      try {
        const notesObj = JSON.parse(saved);
        onUpdate(notesObj[roomId] || fallbackNotes);
      } catch (e) {
        onUpdate(fallbackNotes);
      }
    } else {
      onUpdate(fallbackNotes);
    }
    return () => {};
  }

  const notesRef = collection(db, 'studyRooms', roomId, 'notes');
  return onSnapshot(notesRef, (snapshot) => {
    const notes: any[] = [];
    snapshot.forEach((docSnap) => {
      notes.push({ id: docSnap.id, ...docSnap.data() });
    });
    onUpdate(notes);
  }, (error) => {
    console.error("Firestore room notes sync failed, falling back to local:", error);
    const saved = localStorage.getItem('momentum-study-room-notes');
    if (saved) {
      try {
        const notesObj = JSON.parse(saved);
        onUpdate(notesObj[roomId] || fallbackNotes);
      } catch (e) {}
    }
    handleFirestoreError(error, OperationType.LIST, `studyRooms/${roomId}/notes`);
  });
};

export const addRoomNoteToDb = async (roomId: string, note: { sender: string, title: string, content: string }) => {
  if (!isDbAvailable() || !roomId) return;

  try {
    const notesRef = collection(db, 'studyRooms', roomId, 'notes');
    await addDoc(notesRef, note);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `studyRooms/${roomId}/notes`);
  }
};
