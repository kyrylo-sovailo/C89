const common = require("./common.js");
const util = require("util");

function test(f, ...args)
{
    const parameters = { colors: true, depth: null, compact: true };
    const print = (obj) => util.inspect(obj, parameters);
    process.stdout.write(f.name + "(" + args.map(print).join(", ") + ") = " + print(f(...args)) + "\n");
}

//previous_is_operator
test(common.previous_is_operator, " -> a", 3);
test(common.previous_is_operator, " == a", 3);

//split_comma
test(common.split_comma, "struct Buffer a = { 0, 1 }, b = { 2, 3 }");

//split_identifier
test(common.split_identifier, "*buffer[BUFFER_SIZE]");

//get_first_identifiers
test(common.get_first_identifiers, " long long   int *a ");

//get_type_identifiers
test(common.get_type_identifiers, " long long   int a ");

//parse_lines
test(common.parse_lines, "    int a;\n  int b,\n c;");

//parse_declarations
test(common.parse_declarations, [{ "whitespace": "    ", "declaration": "int a" }]);
test(common.parse_declarations, [{ "whitespace": "    ", "declaration": "int* a" }]);
test(common.parse_declarations, [{ "whitespace": "    ", "declaration": "int *a" }]);

//sort_declarations
test(common.sort_declarations, [
    { "type": "int", "identifier": "a" },
    { "type": "int", "identifier": "b" },
    { "type": "const int", "identifier": "c" }
], "b a c");

//synthesize_declarations
test(common.synthesize_declarations, [
    { "whitespace": "", "type": "int", "prefix": "* ", "identifier": "a", "suffix": "" },
    { "whitespace": "", "type": "int", "prefix": " *", "identifier": "b", "suffix": "" }
]);

//synthesize_declarations_merge
test(common.synthesize_declarations_merge, [
    { "whitespace": "", "type": "int", "prefix": "* ", "identifier": "a", "suffix": "" },
    { "whitespace": "", "type": "int", "prefix": " *", "identifier": "b", "suffix": "" }
]);