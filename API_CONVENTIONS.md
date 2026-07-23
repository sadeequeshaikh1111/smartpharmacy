# API Standards

Naming

GET

POST

PUT

PATCH

DELETE

Response

{
    "success": true,
    "message": "",
    "data": {}
}

Errors

{
    "success": false,
    "message": "Validation failed"
}

Validation

Always use Pydantic.

Never expose database internals.

Return proper HTTP status codes.

Pagination

page

page_size

search

sort

Follow REST principles.
