const path = require('path');

function fixPath(p) {
    return path.normalize(p).replace(/\\/g, '/');
}

module.exports = fixPath;
