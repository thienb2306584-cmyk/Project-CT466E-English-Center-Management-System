exports.ok = (res, data = null, msg = 'success') => {
    res.json({code: 200, data, msg});
}

exports.fail = (res, msg, status = 400) =>{
    res.status(status).json({code: status, data:null, msg});
}