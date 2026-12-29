# Site alarm

The pull request that adds this file is the site's alarm bell. Leave it open.

The "Site check" workflow opens the live site four times a day. If something is
broken for a reader, it comments on that pull request, and the comment wakes the
Claude session that looks after the site. No comments means nothing broke.

Merging or closing the pull request switches the alarm off.
