"use strict";

//Finds what comes before the index character in string
//Returns if it was -> or .
function previous_is_operator(string, index)
{
    while (index > 0 && /\s/.test(string[index - 1])) index--;
    if (index > 1 && string[index - 1] == '.') return true;
    if (index > 2 && string[index - 2] == '-' && string[index - 1] == '>') return true;
    return false;
}

//Splits a string using commas outside brackets
//Returns list of strings
function split_comma(string)
{
    const segments = [];
    var segment = "";
    var depth = 0;
    for (var char of string)
    {
        if ("([{".includes(char)) depth++;
        else if (")]}".includes(char)) depth--;
        if (char == ',' && depth == 0)
        {
            segments.push(segment);
            segment = "";
        }
        else
        {
            segment += char;
        }
    }
    segments.push(segment);
    return segments;
}

//Splits a string using first found identifier
//Returns { identifier, prefix, suffix }
function split_identifier(string)
{
    const identifiers = string.matchAll(/([a-zA-Z_][0-9a-zA-Z_]*)/g);
    for (const match_identifier of identifiers)
    {
        const identifier = match_identifier[0];
        if (["const", "restrict", "volatile"].includes(identifier)) continue;
        return {
            "identifier" : identifier,
            "prefix": string.slice(0, match_identifier.index),
            "suffix": string.slice(match_identifier.index + identifier.length)
        };
    }
    throw new Error(`Identifier not found in "${string}"`)
}

//Parses a line
//Returns list of first space-separated words and the rest of the string
function get_first_identifiers(string)
{
    const first_symbols = string.match(/^[0-9a-zA-Z_ ]*/)[0];
    const first_identifiers = [];
    var last_index = 0;
    for (const match of first_symbols.matchAll(/\S+/g))
    {
        const first_word = match[0];
        if (!/^([a-zA-Z_][0-9a-zA-Z_]*)$/.test(first_word)) break;
        last_index = match.index + first_word.length;
        first_identifiers.push(first_word);
    }
    return { "identifiers": first_identifiers, "rest": string.slice(last_index) };
}

//Parses a declaration
//Returns declaration type
function get_type_identifiers(string)
{
    const first_symbols = string.match(/^[0-9a-zA-Z_ ]*/)[0];
    var first_identifiers_count = 0;
    for (const match of first_symbols.matchAll(/\S+/g))
    {
        const first_word = match[0];
        if (/^([a-zA-Z_][0-9a-zA-Z_]*)$/.test(first_word)) first_identifiers_count++;
        else break;
    }

    const type_identifiers = [];
    var name_found = false;
    var namespace_found = false;
    var last_index = 0;
    var i = 0;
    for (const match of first_symbols.matchAll(/\S+/g))
    {
        const first_word = match[0];
        if (name_found)
        {
            //Name is already found, appending suffixes only
            if (["const", "restrict", "volatile"].includes(first_word))
            {
                type_identifiers.push(first_word);
                last_index = match.index + first_word.length;
            }
            else
            {
                break;
            }
        }
        else if (namespace_found)
        {
            //Previous identifier was namespace specifier, identifier must be the type name
            type_identifiers.push(first_word);
            last_index = match.index + first_word.length;
            name_found = true;
        }
        else if (i == first_identifiers_count - 1)
        {
            //Reached the end, identifier must be the type name
            type_identifiers.push(first_word);
            last_index = match.index + first_word.length;
            name_found = true;
        }
        else if (["signed", "unsigned", "short", "long", "const", "restrict", "volatile"].includes(first_word))
        {
            //Modifier detected
            type_identifiers.push(first_word);
            last_index = match.index + first_word.length;
        }
        else if (["enum", "struct", "union"].includes(first_word))
        {
            //Namespace modifier detected, next identifier must be the type
            type_identifiers.push(first_word);
            last_index = match.index + first_word.length;
            namespace_found = true;
        }
        else
        {
            //Nothing special, identifier must be the type
            type_identifiers.push(first_word);
            last_index = match.index + first_word.length;
            name_found = true;
        }
        i++;
    }
    return { "type": type_identifiers, "rest": string.slice(last_index) };
}


//Parses lines with declarations
//Returns list of { whitespace, declaration }
function parse_lines(lines)
{
    const wait_whitespace_end = 0, wait_declaration_end = 1, wait_endline_end = 2;
    var whitespace_state = wait_endline_end; //State machine for tracking whitespace
    var declaration_state = wait_endline_end; //State machine for tracking declarations
    var whitespace = "";
    var declaration = "";
    var saved_whitespace = "";
    const declarations = [];

    for (var i = 0; i <= lines.length; i++)
    {
        const char = (i < lines.length) ? lines[i] : ';';

        //Whitespace state machine
        if (whitespace_state == wait_whitespace_end)
        {
            if (char == ' ' || char == '\t') whitespace += char;
            else if (char == '\n' || char == '\r') { whitespace = ""; whitespace_state = wait_endline_end; }
            else whitespace_state = wait_declaration_end;
        }
        else if (whitespace_state == wait_declaration_end)
        {
            if (char == '\n' || char == '\r') { whitespace = ""; whitespace_state = wait_endline_end; }
        }
        else
        {
            if (char == ' ' || char == '\t') { whitespace = char; whitespace_state = wait_whitespace_end; }
            else if (char == '\n' || char == '\r') {}
            else whitespace_state = wait_declaration_end;
        }

        //Declaration state machine
        if (declaration_state == wait_declaration_end)
        {
            if (char == ';') { declarations.push({ "whitespace": saved_whitespace, "declaration": declaration }); declaration = ""; declaration_state = wait_endline_end; }
            else if (char == ' ' || char == '\t' || char == '\n' || char == '\r') declaration += ' ';
            else declaration += char;
        }
        else
        {
            if (char == ';' || char == ' ' || char == '\t' || char == '\n' || char == '\r') {}
            else { saved_whitespace = whitespace; declaration = char; declaration_state = wait_declaration_end; }
        }
    }

    return declarations;
}

//Parses declarations
//Returns list of { whitespace, type, prefix, identifier, suffix }
function parse_declarations(declarations)
{
    const parsed_declarations = [];
    for (const declaration of declarations)
    {
        const whitespace = declaration.whitespace;
        const type_identifiers = get_type_identifiers(declaration.declaration);
        const type = type_identifiers.type.join(' ');
        const rest = type_identifiers.rest;
        const variables = split_comma(rest);
        for (const variable of variables)
        {
            const split = split_identifier(variable);
            parsed_declarations.push({
                "whitespace": whitespace,
                "type": type,
                "prefix": split.prefix,
                "identifier": split.identifier,
                "suffix": split.suffix
            });
        }
    }
    return parsed_declarations;
}

//Sorts declarations according to their position in source
//Returns the list of declarations
function sort_declarations(declarations, source)
{
    const find_cost = new RegExp(`\\bconst\\b`);

    //Add info
    const declarations_and_info = [];
    for (const declaration of declarations)
    {
        const is_const = find_cost.test(declaration.type) ? 1 : 0;
        const find_declaration = new RegExp(`\\b${declaration.identifier}\\b`, 'g');
        var position = Infinity;
        while (true)
        {
            const match = find_declaration.exec(source)
            if (match == null) break;
            if (previous_is_operator(source, match.index)) continue;
            position = match.index;
            break;
        }
        declarations_and_info.push({ declaration, is_const, position });
    }

    //Sort
    const compare = (di1, di2) =>
    {
        var difference = di1.is_const - di2.is_const;
        if (difference != 0) return -difference;
        difference = di1.position - di2.position;
        return difference;
    };
    declarations_and_info.sort(compare);

    //Remove info
    declarations = []
    for (const di of declarations_and_info) declarations.push(di.declaration);
    return declarations;
}

//Synthesizes new declaration section
function synthesize_declarations(declarations)
{
    var lines = [];
    for (const declaration of declarations)
    {
        lines.push(`${declaration.whitespace}${declaration.type}${declaration.prefix}${declaration.identifier}${declaration.suffix};\n`);
    }
    return lines.join("");
}

//Synthesizes new declaration section (merging matching types)
function synthesize_declarations_merge(declarations)
{
    var lines = [];
    var type_to_line = {};
    for (const declaration of declarations)
    {
        if (declaration.type in type_to_line)
        {
            const line = type_to_line[declaration.type];
            const space = (declaration.prefix.length > 0 && declaration.prefix[0] == ' ') ? "" : " ";
            lines[line] = lines[line].replace(/;\n$/, `,${space}${declaration.prefix}${declaration.identifier}${declaration.suffix};\n`);
        }
        else
        {
            type_to_line[declaration.type] = lines.length;
            lines.push(`${declaration.whitespace}${declaration.type}${declaration.prefix}${declaration.identifier}${declaration.suffix};\n`);
        }
    }
    return lines.join("");
}

module.exports =
{
    previous_is_operator,
    split_comma,
    split_identifier,
    get_first_identifiers,
    get_type_identifiers,
    parse_lines,
    parse_declarations,
    sort_declarations,
    synthesize_declarations,
    synthesize_declarations_merge
};