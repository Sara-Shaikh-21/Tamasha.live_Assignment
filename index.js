// index.js
const express = require('express');
const app = express();
app.use(express.json());

const PORT = process.env.PORT || 3000;

let tasks = [];
let nextId = 1;

const VALID_STATUSES = ['pending', 'in-progress', 'completed'];

// Helper: find task by id
function findTaskIndex(id) {
    return tasks.findIndex(t => t.id === id);
}

// GET /tasks?status=&page=&limit=
app.get('/tasks', (req, res) => {
    const { status, page = 1, limit = 10 } = req.query;

    let result = tasks.slice(); // copy

    if (status) {
        if (!VALID_STATUSES.includes(status)) {
            return res.status(400).json({ error: `Invalid status. Valid values: ${VALID_STATUSES.join(', ')}` });
        }
        result = result.filter(t => t.status === status);
    }

    const pageNum = parseInt(page, 10);
    const limitNum = parseInt(limit, 10);
    if (isNaN(pageNum) || pageNum < 1 || isNaN(limitNum) || limitNum < 1) {
        return res.status(400).json({ error: 'Invalid page or limit. Both must be positive integers.' });
    }

    const start = (pageNum - 1) * limitNum;
    const end = start + limitNum;
    const paginated = result.slice(start, end);

    res.json({
        total: result.length,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(result.length / limitNum) || 1,
        data: paginated
    });
});

// GET /tasks/:id
app.get('/tasks/:id', (req, res) => {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) return res.status(400).json({ error: 'Invalid id parameter' });

    const task = tasks.find(t => t.id === id);
    if (!task) return res.status(404).json({ error: 'Task not found' });
    res.json(task);
});

// POST /tasks
app.post('/tasks', (req, res) => {
    const { title, description, status = 'pending' } = req.body;

    if (!title || typeof title !== 'string' || title.trim() === '') {
        return res.status(400).json({ error: 'Title is required and must not be empty' });
    }
    if (!description || typeof description !== 'string' || description.trim() === '') {
        return res.status(400).json({ error: 'Description is required and must not be empty' });
    }
    if (!VALID_STATUSES.includes(status)) {
        return res.status(400).json({ error: `Invalid status. Valid values: ${VALID_STATUSES.join(', ')}` });
    }

    const newTask = {
        id: nextId++,
        title: title.trim(),
        description: description.trim(),
        status,
        createdAt: new Date().toISOString()
    };

    tasks.push(newTask);
    res.status(201).json(newTask);
});

// PUT /tasks/:id
app.put('/tasks/:id', (req, res) => {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) return res.status(400).json({ error: 'Invalid id parameter' });

    const index = findTaskIndex(id);
    if (index === -1) return res.status(404).json({ error: 'Task not found' });

    const { title, description, status } = req.body;

    if (title !== undefined) {
        if (typeof title !== 'string' || title.trim() === '') {
            return res.status(400).json({ error: 'Title must not be empty' });
        }
        tasks[index].title = title.trim();
    }

    if (description !== undefined) {
        if (typeof description !== 'string' || description.trim() === '') {
            return res.status(400).json({ error: 'Description must not be empty' });
        }
        tasks[index].description = description.trim();
    }

    if (status !== undefined) {
        if (!VALID_STATUSES.includes(status)) {
            return res.status(400).json({ error: `Invalid status. Valid values: ${VALID_STATUSES.join(', ')}` });
        }
        tasks[index].status = status;
    }

    res.json(tasks[index]);
});

// DELETE /tasks/:id
app.delete('/tasks/:id', (req, res) => {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) return res.status(400).json({ error: 'Invalid id parameter' });

    const index = findTaskIndex(id);
    if (index === -1) return res.status(404).json({ error: 'Task not found' });

    const deleted = tasks.splice(index, 1)[0];
    res.json({ message: 'Task deleted', task: deleted });
});

// Generic error handler for JSON parse errors
app.use((err, req, res, next) => {
    if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
        return res.status(400).json({ error: 'Invalid JSON payload' });
    }
    console.error(err);
    res.status(500).json({ error: 'Internal Server Error' });
});

app.listen(PORT, () => {
    console.log(`Task API server listening on port ${PORT}`);
});
