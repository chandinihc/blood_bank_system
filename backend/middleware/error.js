function notFound(req, res) {
  res.status(404).json({ message: `Route ${req.method} ${req.originalUrl} not found` });
}

function errorHandler(err, req, res, next) {
  console.error(err);
  if (err.code === 'ER_DUP_ENTRY') {
    return res.status(409).json({ message: 'A record with this value already exists' });
  }
  if (err.code === 'ER_NO_REFERENCED_ROW_2') {
    return res.status(400).json({ message: 'One of the selected records no longer exists' });
  }
  if (err.status) return res.status(err.status).json({ message: err.message });
  res.status(500).json({ message: 'Internal server error' });
}

module.exports = { notFound, errorHandler };
