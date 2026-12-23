// A page translated by the browser (Edge and Chrome offer it on their own when the page's language is not the reader's) has its text nodes swapped for the
// translator's own (`<font>` wrappers holding the translated words). React still holds the old nodes, so its next `removeChild` or `insertBefore` names a node
// that is no longer a child of its parent, the browser throws `NotFoundError`, and React throws the whole tree away: on a board, the game is gone until a reload,
// and it happens again a minute later (a Japanese player on Edge on Hanabi, 30 times in an hour, 2026-12-21). The fix the React team points to
// (facebook/react#11538) is to make those two calls forgiving, once, before React touches the page: a node that moved inside the parent is found where it is,
// one that is gone is left alone, and anything else goes through untouched. The translation keeps working, which is what the reader wanted.

/**
 * The script of the head of every root layout (the hub's, the games', the gamemaster's), run before React. Plain ES5, with no import, so that the head carries it
 * as it is; `translation-guard.test.ts` runs it against a small model of the DOM.
 */
export const TRANSLATION_GUARD_SCRIPT = `(function(){try{
var P=typeof Node==="function"&&Node.prototype;if(!P||P.__pbgoTranslationGuard)return;P.__pbgoTranslationGuard=true;
var remove=P.removeChild,insert=P.insertBefore;
function under(parent,node){while(node&&node.parentNode!==parent)node=node.parentNode;return node}
P.removeChild=function(child){
if(child&&child.parentNode!==this){var moved=under(this,child);if(moved&&child.parentNode)return remove.call(child.parentNode,child);return child}
return remove.apply(this,arguments)};
P.insertBefore=function(node,before){
if(before&&before.parentNode!==this){var at=under(this,before);return insert.call(this,node,at||null)}
return insert.apply(this,arguments)};
}catch(x){}})()`
