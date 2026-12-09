"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports._getAttributes = _getAttributes;
exports.getAndFormatTicketAttributes = getAndFormatTicketAttributes;
exports.isTicketNode = isTicketNode;
const spinal_env_viewer_plugin_documentation_service_1 = require("spinal-env-viewer-plugin-documentation-service");
const spinal_service_ticket_1 = require("spinal-service-ticket");
async function _getAttributes(node) {
    const attributes = await spinal_env_viewer_plugin_documentation_service_1.serviceDocumentation.getAllAttributes(node);
    return attributes.reduce((acc, attr) => {
        acc[attr.label.get()] = attr.value.get();
        return acc;
    }, {});
}
function getAndFormatTicketAttributes(attributes) {
    const keys = ["priority", "description", "declarer_id", "processId", "stepId", "contextId", "creationDate"];
    const obj = {};
    for (const key of keys) {
        obj[key] = attributes[key];
    }
    return obj;
    // const foundCategory = attributes.find((attr) => attr.category === TICKET_ATTRIBUTE_CATEGORY_NAME);
    // if (!foundCategory) return {};
    // return foundCategory.attributes.reduce((acc, { label, value }) => {
    // 	acc[label] = value;
    // 	return acc;
    // }, {} as Record<string, any>);
}
function isTicketNode(type) {
    return type === spinal_service_ticket_1.TIKET_TYPE;
}
//# sourceMappingURL=functions.js.map