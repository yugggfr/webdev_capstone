import { useState } from 'react';
import LessonForm from './LessonForm.jsx';

const ModuleEditor = ({
  modules = [],
  disabled = false,
  onAddModule,
  onUpdateModule,
  onDeleteModule,
  onCreateLesson,
  onUpdateLesson,
  onDeleteLesson
}) => {
  const [newModuleTitle, setNewModuleTitle] = useState('');
  const [newModuleOrder, setNewModuleOrder] = useState(modules.length + 1);
  const [editingModuleId, setEditingModuleId] = useState(null);
  const [editModuleTitle, setEditModuleTitle] = useState('');
  const [editModuleOrder, setEditModuleOrder] = useState(1);
  const [addingLessonModuleId, setAddingLessonModuleId] = useState(null);
  const [editingLesson, setEditingLesson] = useState(null);
  const [busy, setBusy] = useState(false);

  const sortedModules = [...modules].sort(
    (a, b) => (a.order ?? 0) - (b.order ?? 0)
  );

  const handleAddModule = async (e) => {
    e.preventDefault();
    if (!newModuleTitle.trim()) return;
    setBusy(true);
    try {
      await onAddModule({
        title: newModuleTitle.trim(),
        order: Number(newModuleOrder) || modules.length + 1
      });
      setNewModuleTitle('');
      setNewModuleOrder(modules.length + 2);
    } finally {
      setBusy(false);
    }
  };

  const startEditModule = (mod) => {
    setEditingModuleId(mod._id);
    setEditModuleTitle(mod.title);
    setEditModuleOrder(mod.order ?? 1);
  };

  const handleSaveModule = async (e, moduleId) => {
    e.preventDefault();
    if (!editModuleTitle.trim()) return;
    setBusy(true);
    try {
      await onUpdateModule(moduleId, {
        title: editModuleTitle.trim(),
        order: Number(editModuleOrder) || 1
      });
      setEditingModuleId(null);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="module-editor">
      {!disabled && (
        <form className="card form inline-module-form" onSubmit={handleAddModule}>
          <h3>Add Module</h3>
          <div className="form-row">
            <div className="form-group">
              <label>Module Title</label>
              <input
                type="text"
                className="input"
                value={newModuleTitle}
                onChange={(e) => setNewModuleTitle(e.target.value)}
                placeholder="e.g. Module 1: Getting Started"
                required
              />
            </div>
            <div className="form-group form-group-sm">
              <label>Order</label>
              <input
                type="number"
                min="1"
                className="input"
                value={newModuleOrder}
                onChange={(e) => setNewModuleOrder(e.target.value)}
              />
            </div>
          </div>
          <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>
            Add Module
          </button>
        </form>
      )}

      {sortedModules.length === 0 ? (
        <p className="empty-state">No modules yet. Add your first module above.</p>
      ) : (
        <div className="module-list">
          {sortedModules.map((mod) => {
            const sortedLessons = [...(mod.lessons || [])].sort(
              (a, b) => (a.order ?? 0) - (b.order ?? 0)
            );
            const isEditingMod = editingModuleId === mod._id;

            return (
              <div key={mod._id} className="card module-card">
                <div className="module-header">
                  {isEditingMod ? (
                    <form
                      className="inline-edit-row"
                      onSubmit={(e) => handleSaveModule(e, mod._id)}
                    >
                      <input
                        type="text"
                        className="input"
                        value={editModuleTitle}
                        onChange={(e) => setEditModuleTitle(e.target.value)}
                        required
                      />
                      <input
                        type="number"
                        min="1"
                        className="input input-order"
                        value={editModuleOrder}
                        onChange={(e) => setEditModuleOrder(e.target.value)}
                      />
                      <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>
                        Save
                      </button>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => setEditingModuleId(null)}
                      >
                        Cancel
                      </button>
                    </form>
                  ) : (
                    <>
                      <div>
                        <span className="order-tag">#{mod.order}</span>
                        <strong>{mod.title}</strong>
                      </div>
                      {!disabled && (
                        <div className="btn-group">
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() =>
                              setAddingLessonModuleId(
                                addingLessonModuleId === mod._id ? null : mod._id
                              )
                            }
                          >
                            + Add Lesson
                          </button>
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() => startEditModule(mod)}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            onClick={() => onDeleteModule(mod._id)}
                          >
                            Delete
                          </button>
                        </div>
                      )}
                    </>
                  )}
                </div>

                {addingLessonModuleId === mod._id && !disabled && (
                  <div className="nested-panel">
                    <h4>New Lesson</h4>
                    <LessonForm
                      defaultOrder={sortedLessons.length + 1}
                      submitLabel="Create Lesson"
                      onSubmit={async (payload) => {
                        await onCreateLesson(mod._id, payload);
                        setAddingLessonModuleId(null);
                      }}
                      onCancel={() => setAddingLessonModuleId(null)}
                    />
                  </div>
                )}

                <div className="lesson-admin-list">
                  {sortedLessons.length === 0 ? (
                    <p className="muted-text">No lessons in this module yet.</p>
                  ) : (
                    sortedLessons.map((lesson) => (
                      <div key={lesson._id} className="lesson-admin-item">
                        {editingLesson && editingLesson._id === lesson._id ? (
                          <LessonForm
                            initialValues={lesson}
                            submitLabel="Update Lesson"
                            onSubmit={async (payload) => {
                              await onUpdateLesson(lesson._id, payload);
                              setEditingLesson(null);
                            }}
                            onCancel={() => setEditingLesson(null)}
                          />
                        ) : (
                          <div className="lesson-admin-row">
                            <div>
                              <span className="order-tag">#{lesson.order}</span>
                              <span className="lesson-title-text">{lesson.title}</span>
                              <span className="pill pill-muted">{lesson.contentType}</span>
                              <span className="muted-text">{lesson.durationMinutes} min</span>
                            </div>
                            {!disabled && (
                              <div className="btn-group">
                                <button
                                  type="button"
                                  className="btn btn-outline btn-sm"
                                  onClick={() => setEditingLesson(lesson)}
                                >
                                  Edit
                                </button>
                                <button
                                  type="button"
                                  className="btn btn-danger btn-sm"
                                  onClick={() => onDeleteLesson(lesson._id)}
                                >
                                  Delete
                                </button>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default ModuleEditor;
