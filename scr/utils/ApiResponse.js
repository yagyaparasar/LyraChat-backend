class ApiResponse {
    constructor(statusCode, data, message="Success" ){
        this.statusCode = statusCode < 400;
        this.message = message;
        this.data = data;
        this.success = true;
        this.error = [];
    }
}

export default ApiResponse;