// ============================================================================
// DATA MODEL
// ============================================================================

/**
 * Todo interface definition
 * @typedef {Object} Todo
 * @property {string} id - Unique identifier for the todo
 * @property {string} description - Description text of the todo
 * @property {boolean} completed - Completion status
 * @property {number} createdAt - Timestamp when todo was created
 */

// ============================================================================
// STORAGE SERVICE
// ============================================================================

const StorageService = {
    STORAGE_KEY: 'todos',

    /**
     * Save todos array to localStorage
     * @param {Todo[]} todos - Array of todos to save
     */
    saveTodos(todos) {
        try {
            const todosJson = JSON.stringify(todos);
            localStorage.setItem(this.STORAGE_KEY, todosJson);
        } catch (error) {
            console.error('Failed to save todos to localStorage:', error);
            // Continue with in-memory state
        }
    },

    /**
     * Load todos from localStorage
     * @returns {Todo[]} Array of todos or empty array if none found
     */
    loadTodos() {
        try {
            const todosJson = localStorage.getItem(this.STORAGE_KEY);
            if (!todosJson) {
                return [];
            }
            const todos = JSON.parse(todosJson);
            // Validate that we got an array
            if (!Array.isArray(todos)) {
                console.error('Corrupted data in localStorage: expected array');
                return [];
            }
            return todos;
        } catch (error) {
            console.error('Failed to load todos from localStorage:', error);
            // Continue with empty in-memory state
            return [];
        }
    }
};

// ============================================================================
// TODO MANAGER (Business Logic)
// ============================================================================

const TodoManager = {
    todos: [],

    /**
     * Generate a unique ID using timestamp + random suffix
     * @returns {string} Unique ID
     */
    generateId() {
        return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    },

    /**
     * Validate todo description
     * @param {string} description - Description to validate
     * @returns {boolean} True if valid
     * @throws {Error} If description is invalid
     */
    validateDescription(description) {
        if (!description || description.trim() === '') {
            throw new Error('Todo description cannot be empty');
        }
        return true;
    },

    /**
     * Create a new todo
     * @param {string} description - Description of the todo
     * @returns {Todo} The created todo
     * @throws {Error} If description is invalid
     */
    createTodo(description) {
        this.validateDescription(description);

        const todo = {
            id: this.generateId(),
            description: description.trim(),
            completed: false,
            createdAt: Date.now()
        };

        this.todos.push(todo);
        StorageService.saveTodos(this.todos);
        return todo;
    },

    /**
     * Get all todos
     * @returns {Todo[]} Array of all todos
     */
    getTodos() {
        return this.todos;
    },

    /**
     * Toggle the completion status of a todo
     * @param {string} id - ID of the todo to toggle
     * @returns {Todo|null} The updated todo or null if not found
     */
    toggleTodo(id) {
        const todo = this.todos.find(t => t.id === id);
        if (todo) {
            todo.completed = !todo.completed;
            StorageService.saveTodos(this.todos);
            return todo;
        }
        return null;
    },

    /**
     * Delete a todo by ID
     * @param {string} id - ID of the todo to delete
     * @returns {boolean} True if deleted, false if not found
     */
    deleteTodo(id) {
        const initialLength = this.todos.length;
        this.todos = this.todos.filter(t => t.id !== id);
        const wasDeleted = this.todos.length < initialLength;
        if (wasDeleted) {
            StorageService.saveTodos(this.todos);
        }
        return wasDeleted;
    },

    /**
     * Load todos from storage during initialization
     */
    loadTodos() {
        this.todos = StorageService.loadTodos();
    }
};

// ============================================================================
// UI CONTROLLER (Rendering Logic)
// ============================================================================

const UIController = {
    /**
     * Get DOM element references
     */
    getElements() {
        return {
            todoInput: document.getElementById('todo-input'),
            addTodoBtn: document.getElementById('add-todo-btn'),
            todoListContainer: document.getElementById('todo-list-container'),
            emptyStateContainer: document.getElementById('empty-state-container'),
            errorContainer: document.getElementById('error-container')
        };
    },

    /**
     * Render all todos
     * @param {Todo[]} todos - Array of todos to render
     */
    renderTodos(todos) {
        const { todoListContainer, emptyStateContainer } = this.getElements();

        if (todos.length === 0) {
            todoListContainer.innerHTML = '';
            this.renderEmptyState();
            return;
        }

        // Clear empty state
        emptyStateContainer.innerHTML = '';

        // Create todo list
        const ul = document.createElement('ul');
        ul.className = 'todo-list';

        todos.forEach(todo => {
            const li = document.createElement('li');
            li.className = `todo-item ${todo.completed ? 'completed' : ''}`;

            // Checkbox
            const checkbox = document.createElement('input');
            checkbox.type = 'checkbox';
            checkbox.className = 'todo-checkbox';
            checkbox.checked = todo.completed;
            checkbox.setAttribute('aria-label', `Mark "${todo.description}" as ${todo.completed ? 'incomplete' : 'complete'}`);
            checkbox.dataset.id = todo.id;

            // Description
            const description = document.createElement('span');
            description.className = 'todo-description';
            description.textContent = todo.description;

            // Delete button
            const deleteBtn = document.createElement('button');
            deleteBtn.className = 'delete-btn';
            deleteBtn.textContent = 'Delete';
            deleteBtn.setAttribute('aria-label', `Delete "${todo.description}"`);
            deleteBtn.dataset.id = todo.id;

            li.appendChild(checkbox);
            li.appendChild(description);
            li.appendChild(deleteBtn);
            ul.appendChild(li);
        });

        todoListContainer.innerHTML = '';
        todoListContainer.appendChild(ul);
    },

    /**
     * Render empty state message
     */
    renderEmptyState() {
        const { emptyStateContainer } = this.getElements();
        const emptyState = document.createElement('div');
        emptyState.className = 'empty-state';
        emptyState.textContent = 'No todos yet. Add one above!';
        emptyStateContainer.innerHTML = '';
        emptyStateContainer.appendChild(emptyState);
    },

    /**
     * Render error message
     * @param {string} message - Error message to display
     */
    renderError(message) {
        const { errorContainer } = this.getElements();
        const errorDiv = document.createElement('div');
        errorDiv.className = 'error-message';
        errorDiv.textContent = message;
        errorContainer.innerHTML = '';
        errorContainer.appendChild(errorDiv);
    },

    /**
     * Clear error message
     */
    clearError() {
        const { errorContainer } = this.getElements();
        errorContainer.innerHTML = '';
    },

    /**
     * Clear input field
     */
    clearInput() {
        const { todoInput } = this.getElements();
        todoInput.value = '';
    }
};

// ============================================================================
// EVENT HANDLERS
// ============================================================================

const EventHandlers = {
    /**
     * Handle creating a new todo
     */
    handleCreateTodo() {
        const { todoInput } = UIController.getElements();
        const description = todoInput.value;

        try {
            // Clear any existing errors
            UIController.clearError();

            // Create the todo
            TodoManager.createTodo(description);

            // Clear input and re-render
            UIController.clearInput();
            UIController.renderTodos(TodoManager.getTodos());
            
            // Focus back on input for better UX
            todoInput.focus();
        } catch (error) {
            // Display validation error
            UIController.renderError(error.message);
        }
    },

    /**
     * Handle toggling a todo's completion status
     * @param {string} id - ID of the todo to toggle
     */
    handleToggleTodo(id) {
        TodoManager.toggleTodo(id);
        UIController.renderTodos(TodoManager.getTodos());
    },

    /**
     * Handle deleting a todo
     * @param {string} id - ID of the todo to delete
     */
    handleDeleteTodo(id) {
        TodoManager.deleteTodo(id);
        UIController.renderTodos(TodoManager.getTodos());
    },

    /**
     * Handle input field changes (clear error on user input)
     */
    handleInputChange() {
        UIController.clearError();
    },

    /**
     * Attach all event listeners
     */
    attachEventListeners() {
        const { todoInput, addTodoBtn, todoListContainer } = UIController.getElements();

        // Add todo button click
        addTodoBtn.addEventListener('click', () => {
            this.handleCreateTodo();
        });

        // Enter key in input field
        todoInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.handleCreateTodo();
            }
        });

        // Clear error on input change
        todoInput.addEventListener('input', () => {
            this.handleInputChange();
        });

        // Event delegation for todo list (checkboxes and delete buttons)
        todoListContainer.addEventListener('click', (e) => {
            // Handle checkbox toggle
            if (e.target.classList.contains('todo-checkbox')) {
                const id = e.target.dataset.id;
                this.handleToggleTodo(id);
            }

            // Handle delete button
            if (e.target.classList.contains('delete-btn')) {
                const id = e.target.dataset.id;
                this.handleDeleteTodo(id);
            }
        });

        // Handle checkbox changes via keyboard
        todoListContainer.addEventListener('change', (e) => {
            if (e.target.classList.contains('todo-checkbox')) {
                const id = e.target.dataset.id;
                this.handleToggleTodo(id);
            }
        });
    }
};

// ============================================================================
// APPLICATION INITIALIZATION
// ============================================================================

/**
 * Initialize the application
 */
function initApp() {
    // Load persisted todos
    TodoManager.loadTodos();

    // Render initial todo list
    UIController.renderTodos(TodoManager.getTodos());

    // Attach all event listeners
    EventHandlers.attachEventListeners();

    console.log('Todo Application initialized successfully');
}

// Initialize app when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initApp);
} else {
    initApp();
}
