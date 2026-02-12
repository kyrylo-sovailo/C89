const vscode = require("vscode");
const common = require("./common.js");

function sort(merge = false)
{
    const editor = vscode.window.activeTextEditor;
    if (!editor) return;
    const selection = editor.selection;
    const document = editor.document;

    //Get selected lines
    var lines = "";
    for (var line = selection.start.line; line <= selection.end.line; line++)
    {
        lines += document.lineAt(line).text + '\n';
    }

    //Get function text
    var source = "";
    var depth = 0;
    loop:
    for (var line = selection.end.line + 1; line < document.lineCount; line++)
    {
        for (const char of document.lineAt(line).text)
        {
            source += char;
            if (char == '{')
            {
                depth++;
            }
            if (char == '}')
            {
                depth--;
                if (depth < 0) break loop;
            }
        }
        source += "\n";
    }

    //Logics
    var declarations = common.parse_lines(lines);
    declarations = common.parse_declarations(declarations);
    declarations = common.sort_declarations(declarations, source);
    var replacement;
    if (merge) replacement = common.synthesize_declarations_merge(declarations);
    else replacement = common.synthesize_declarations(declarations);

    //Insert
    const range = new vscode.Range(selection.start.line, 0, selection.end.line + 1, 0);
    editor.edit(edit => { edit.replace(range, replacement); });
}

function sort_no_merge()
{
    sort(false);
}

function sort_merge()
{
    sort(true);
}

function activate(context)
{
    context.subscriptions.push(
        vscode.commands.registerCommand("sort89.sort", sort_no_merge),
        vscode.commands.registerCommand("sort89.sort_merge", sort_merge)
    );
}

function deactivate()
{}

module.exports =
{
    activate,
    deactivate
};
