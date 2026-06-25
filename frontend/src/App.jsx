import React, { useState } from 'react';
import { useQuery, useMutation, gql } from '@apollo/client';
import {
  Plus,
  Trash2,
  Terminal,
  ListTodo,
  Play,
  RefreshCw,
  Check,
} from 'lucide-react';

// GraphQL operations for the React component
const GET_TODOS = gql`
  query GetTodos {
    todos {
      id
      title
      completed
      createdAt
    }
  }
`;

const CREATE_TODO = gql`
  mutation CreateTodo($title: String!) {
    createTodo(title: $title) {
      id
      title
      completed
      createdAt
    }
  }
`;

const TOGGLE_TODO = gql`
  mutation ToggleTodo($id: ID!, $completed: Boolean!) {
    toggleTodo(id: $id, completed: $completed) {
      id
      title
      completed
    }
  }
`;

const DELETE_TODO = gql`
  mutation DeleteTodo($id: ID!) {
    deleteTodo(id: $id) {
      id
    }
  }
`;

// Playground Preset Queries
const PRESETS = {
  getTodos: {
    name: 'Query: Get Todos',
    query: `query GetTodos {
  todos {
    id
    title
    completed
    createdAt
  }
}`,
    variables: '{}',
  },
  createTodo: {
    name: 'Mutation: Create Todo',
    query: `mutation CreateTodo($title: String!) {
  createTodo(title: $title) {
    id
    title
    completed
  }
}`,
    variables: `{\n  "title": "Learn GraphQL with Prisma"\n}`,
  },
  toggleTodo: {
    name: 'Mutation: Toggle Todo',
    query: `mutation ToggleTodo($id: ID!, $completed: Boolean!) {
  toggleTodo(id: $id, completed: $completed) {
    id
    completed
  }
}`,
    variables: `{\n  "id": "REPLACE_WITH_TODO_ID",\n  "completed": true\n}`,
  },
  deleteTodo: {
    name: 'Mutation: Delete Todo',
    query: `mutation DeleteTodo($id: ID!) {
  deleteTodo(id: $id) {
    id
  }
}`,
    variables: `{\n  "id": "REPLACE_WITH_TODO_ID"\n}`,
  },
};

function App() {
  const [newTodoTitle, setNewTodoTitle] = useState('');
  
  // Playground states
  const [activePreset, setActivePreset] = useState('getTodos');
  const [queryText, setQueryText] = useState(PRESETS.getTodos.query);
  const [variablesText, setVariablesText] = useState(PRESETS.getTodos.variables);
  const [playgroundResponse, setPlaygroundResponse] = useState(null);
  const [playgroundLoading, setPlaygroundLoading] = useState(false);
  const [playgroundError, setPlaygroundError] = useState(null);

  // Apollo queries/mutations for the Todo app section
  const { loading, error, data, refetch } = useQuery(GET_TODOS);
  const [createTodo] = useMutation(CREATE_TODO, {
    refetchQueries: [{ query: GET_TODOS }],
  });
  const [toggleTodo] = useMutation(TOGGLE_TODO);
  const [deleteTodo] = useMutation(DELETE_TODO, {
    refetchQueries: [{ query: GET_TODOS }],
  });

  // Calculate stats
  const todos = data?.todos || [];
  const completedCount = todos.filter((t) => t.completed).length;
  const progressPercent = todos.length > 0 ? Math.round((completedCount / todos.length) * 100) : 0;

  // Handle preset change
  const handlePresetChange = (presetKey) => {
    setActivePreset(presetKey);
    setQueryText(PRESETS[presetKey].query);
    setVariablesText(PRESETS[presetKey].variables);
  };

  // Run custom raw GraphQL request via fetch
  const handleRunPlayground = async () => {
    setPlaygroundLoading(true);
    setPlaygroundError(null);
    setPlaygroundResponse(null);

    try {
      let parsedVars = {};
      if (variablesText.trim()) {
        parsedVars = JSON.parse(variablesText);
      }

      const res = await fetch('http://localhost:4000/graphql', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          query: queryText,
          variables: parsedVars,
        }),
      });

      const result = await res.json();
      setPlaygroundResponse(result);
    } catch (err) {
      setPlaygroundError(err.message || 'GraphQL Request Failed');
    } finally {
      setPlaygroundLoading(false);
    }
  };

  // Handle Form submit for Quick Create
  const handleCreateTodo = async (e) => {
    e.preventDefault();
    if (!newTodoTitle.trim()) return;

    try {
      await createTodo({ variables: { title: newTodoTitle } });
      setNewTodoTitle('');
    } catch (err) {
      console.error(err);
    }
  };

  // Handle Toggle
  const handleToggle = async (id, completed) => {
    try {
      await toggleTodo({
        variables: { id, completed: !completed },
        optimisticResponse: {
          toggleTodo: {
            __typename: 'Todo',
            id,
            completed: !completed,
          },
        },
      });
    } catch (err) {
      console.error(err);
    }
  };

  // Handle Delete
  const handleDelete = async (id) => {
    try {
      await deleteTodo({ variables: { id } });
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="app-container">
      <header>
        <h1>GraphQL Task Dashboard</h1>
        <p>A pure GraphQL App powered by Node/Express, Apollo Server, Prisma, & MongoDB</p>
      </header>

      <div className="dashboard-grid">
        {/* Left Card: Todo App */}
        <section className="glass-card">
          <h2 className="card-title">
            <ListTodo size={24} />
            Quick Todo Manager
          </h2>

          <form onSubmit={handleCreateTodo} className="form-group">
            <input
              type="text"
              placeholder="What needs to be done?"
              value={newTodoTitle}
              onChange={(e) => setNewTodoTitle(e.target.value)}
            />
            <button type="submit" className="btn btn-primary">
              <Plus size={18} />
              Add Task
            </button>
          </form>

          {loading ? (
            <div className="empty-state">Loading todos...</div>
          ) : error ? (
            <div className="empty-state" style={{ color: '#f87171' }}>
              Error: {error.message}. Is the server running?
            </div>
          ) : todos.length === 0 ? (
            <div className="empty-state">No tasks found. Add some above!</div>
          ) : (
            <div className="todo-list">
              {todos.map((todo) => (
                <div key={todo.id} className="todo-item">
                  <div
                    className="todo-content"
                    onClick={() => handleToggle(todo.id, todo.completed)}
                  >
                    <div className={`todo-checkbox ${todo.completed ? 'checked' : ''}`}>
                      {todo.completed && <Check size={14} />}
                    </div>
                    <span className={`todo-title ${todo.completed ? 'completed' : ''}`}>
                      {todo.title}
                    </span>
                  </div>
                  <button
                    onClick={() => handleDelete(todo.id)}
                    className="delete-btn"
                    title="Delete Task"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}
            </div>
          )}

          {todos.length > 0 && (
            <div className="stats-bar-container">
              <div className="stats-bar">
                <span>
                  {completedCount} of {todos.length} completed
                </span>
                <button
                  onClick={() => refetch()}
                  className="delete-btn"
                  style={{ display: 'inline-flex', gap: '4px', alignItems: 'center' }}
                  title="Refetch list"
                >
                  <RefreshCw size={14} /> Refresh
                </button>
              </div>
              <div className="progress-container">
                <div
                  className="progress-bar"
                  style={{ width: `${progressPercent}%` }}
                ></div>
              </div>
            </div>
          )}
        </section>

        {/* Right Card: Custom GraphQL Playground */}
        <section className="glass-card">
          <h2 className="card-title">
            <Terminal size={24} />
            GraphQL Custom Requester
          </h2>
          <p style={{ fontSize: '0.85rem', color: '#94a3b8', marginTop: '-0.5rem', marginBottom: '1rem' }}>
            Run custom queries or mutations directly. Edit the fields below and press 'Run'.
          </p>

          <div className="playground-presets">
            {Object.keys(PRESETS).map((key) => (
              <button
                key={key}
                className={`preset-chip ${activePreset === key ? 'active' : ''}`}
                onClick={() => handlePresetChange(key)}
              >
                {PRESETS[key].name}
              </button>
            ))}
          </div>

          <div className="textarea-container">
            <label style={{ fontSize: '0.8rem', color: '#94a3b8', display: 'block', marginBottom: '0.25rem' }}>
              GraphQL Document (Query / Mutation)
            </label>
            <textarea
              className="query-textarea"
              value={queryText}
              onChange={(e) => setQueryText(e.target.value)}
              placeholder="Write your GraphQL here..."
            />
          </div>

          <div className="textarea-container">
            <label style={{ fontSize: '0.8rem', color: '#94a3b8', display: 'block', marginBottom: '0.25rem' }}>
              Variables (JSON format)
            </label>
            <textarea
              className="query-textarea"
              style={{ height: '80px' }}
              value={variablesText}
              onChange={(e) => setVariablesText(e.target.value)}
              placeholder="{}"
            />
          </div>

          <button
            onClick={handleRunPlayground}
            disabled={playgroundLoading}
            className="btn btn-primary"
            style={{ width: '100%', background: 'linear-gradient(135deg, #a855f7 0%, #7c3aed 100%)', boxShadow: '0 4px 12px rgba(124, 58, 237, 0.3)' }}
          >
            {playgroundLoading ? <RefreshCw size={18} style={{ animation: 'spin 1s linear infinite' }} /> : <Play size={18} />}
            Execute GraphQL Request
          </button>

          <div className="response-container">
            <div className="response-header">
              <span>Response Output</span>
              {playgroundLoading && <span className="badge badge-pending">RUNNING</span>}
              {playgroundResponse && <span className="badge badge-success">200 OK</span>}
            </div>
            <pre className="response-box">
              {playgroundError
                ? `Error: ${playgroundError}`
                : playgroundResponse
                ? JSON.stringify(playgroundResponse, null, 2)
                : 'Execute a query to see the JSON results...'}
            </pre>
          </div>
        </section>
      </div>
    </div>
  );
}

export default App;
