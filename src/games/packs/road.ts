// The stories for Crossroads. Each one stops at three places and asks what happens next, and at the end you hear how it
// really went. They were written for this app one at a time, with the whole passage (King James) open beside them, and
// then checked by a script against the full text: every length, every reference, and every phrase in curly quotes that
// comes from the Bible, word for word. In the silly ways people (and one donkey) say things that are not in the Bible;
// God, Jesus and the angels never do. Any way can come after any other, so each `ask` puts you back on the road by
// itself and no `then` leans on an earlier choice: every join was read through, and every story along several routes.
// A sign (`say`) has no quotation marks or question mark, because the share text puts it in quotation marks. "true way"
// over each story says which of its ways is the one in the Bible (1 is the first), and "Also" names the other verses it
// draws on. The game never says it while you are choosing. Solo play goes through them in this order, Old and New
// Testament in turn.

import type { RoadItem } from '../types';

export const ROADS: readonly RoadItem[] = [
  // true way: 2, 1, 3
  {
    title: 'Peter on the water',
    ref: 'Matthew 14:24-33',
    start: 'You are in a boat with Peter and the others, in the last dark hours before morning. The wind has been against you all night, and your sleeves are full of lake. Then somebody points. Out there, on top of the water, a person is walking toward you.',
    steps: [
      {
        ask: '“Be of good cheer; it is I; be not afraid.” It is Jesus. What does Peter do?',
        options: [
          { say: 'Hide under the net', then: 'The net smells of fish, and Peter’s feet stick out. It is not a good hiding place. He comes out with a scale in his beard.' },
          { say: 'Ask to come too', then: '“Bid me come unto thee on the water.” It is out of Peter’s mouth before he has thought about it. Everyone stops rowing.' },
          { say: 'Throw him a rope', then: 'The rope lands with a smack. You all look at it, floating. Then you look at Jesus, standing. Nobody mentions the rope again.' },
        ],
      },
      {
        ask: 'One word comes across the waves: “Come.” Now what?',
        options: [
          { say: 'Step over the side', then: 'One foot. Then the other one. The water holds. It actually holds. In the boat, nobody is breathing.' },
          { say: 'Test it with an oar', then: 'The oar gets wet. This proves nothing. In the end there is only one way to find out.' },
          { say: 'Line up his sandals first', then: 'He puts his sandals side by side. He turns them to face the front. Then he is out of sandals, and there is the side of the boat, and there is the water.' },
        ],
      },
      {
        ask: 'Peter is out on the lake now, and the wind is howling. Where does he look?',
        options: [
          { say: 'At his own feet', then: 'Two feet, ten toes, one lake. The more he thinks about it, the less he understands it, and the lower he gets.' },
          { say: 'At Jesus', then: 'For a few steps there is no wind. Or there is, and he has stopped minding.' },
          { say: 'At the wind and the waves', then: 'The waves are much bigger from down here. He is afraid. First his ankles go under, and then his knees.' },
        ],
      },
    ],
    truth: 'Peter walked on the water. Then he saw the wind, and was afraid, and began to sink. “Lord, save me,” he cried. “And immediately Jesus stretched forth his hand, and caught him.” The hand came first, and the question after: why did you doubt? They got into the boat, and the wind stopped.',
    level: 1,
  },
  // true way: 3, 1, 2. Also: Jonah 2:1-10, Jonah 3:1-3
  {
    title: 'Jonah buys a ticket',
    ref: 'Jonah 1:1-17',
    start: 'God has told Jonah to get up and go to Nineveh, that great city. Jonah has got up. So far, so good. Now he is standing in the harbor at Joppa. It smells of tar and fish, the gulls are shouting, and a ship is about to leave for Tarshish.',
    steps: [
      {
        ask: 'Nineveh is one way. The ship is going the other way. What does Jonah do?',
        options: [
          { say: 'Send Nineveh a letter', then: '“Dear Nineveh, please stop it.” He reads it over. It needs something. He goes for a walk along the ships to think.' },
          { say: 'Set off for Nineveh', then: 'He gets as far as the town gate. It is a long road, and it has Nineveh at the end of it. He remembers something he left down at the harbor.' },
          { say: 'Buy a ticket for the ship', then: 'He pays the whole fare and does not ask about the way back. He seems to think that God has never heard of boats.' },
        ],
      },
      {
        ask: 'The ship sails with Jonah on it. Then a storm hits, so big that the planks groan. Where is he?',
        options: [
          { say: 'Fast asleep below', then: 'The captain stands over Jonah, dripping. “What meanest thou, O sleeper? arise, call upon thy God.” Jonah had been hoping to avoid exactly that.' },
          { say: 'Helping, with a bucket', then: 'Jonah throws the water out. The sea hands it straight back. They go on like this for some time.' },
          { say: 'Up the mast, keeping watch', then: 'There is a fine view of the storm from up the mast. Jonah comes down greener than he went up.' },
        ],
      },
      {
        ask: 'The sailors cast lots to see whose fault it is, and the lot falls on Jonah. What does he do?',
        options: [
          { say: 'Say it was like this when he got on', then: 'It was not like this when he got on. It was a lovely day. Several people remember it.' },
          { say: 'Tell them to throw him in', then: '“So shall the sea be calm unto you,” he says. They do not want to do it. They row for land as hard as they can, and the sea will not let them.' },
          { say: 'Ask for best of three', then: 'They cast the lots again. Jonah. They cast them again. Jonah. He asks if he could have a look at those lots.' },
        ],
      },
    ],
    truth: 'The sailors threw Jonah in, and the sea grew calm. But God had a great fish ready, and for three days and three nights Jonah was inside it, praying in the dark: “Salvation is of the Lord.” The fish put him out on dry land. God told him a second time to go to Nineveh, and this time he went.',
    level: 1,
  },
  // true way: 3, 2, 1
  {
    title: 'Zacchaeus up a tree',
    ref: 'Luke 19:1-10',
    start: 'Jericho, and the whole town is in the street. Dust, elbows, somebody’s goat. Jesus is coming this way. Behind you a small, rich man is jumping up and down to see. It is Zacchaeus, who collects the taxes, so nobody is going to let him through.',
    steps: [
      {
        ask: 'All he can see is backs. What does Zacchaeus do?',
        options: [
          { say: 'Stand on a melon', then: 'The melon holds him for a moment. Then it does not. Now he is shorter than before, with melon in his sandal. A little way down the road there is a tree.' },
          { say: 'Ask a tall man for a boost', then: 'The tall man thinks about his last tax bill, and says that he has a bad back. So does the next man. That leaves the tree over there.' },
          { say: 'Climb a tree', then: 'He runs on ahead, and up he goes, robe and all, like a boy of seven. It is a sycamore, and he can see the whole road from up there.' },
        ],
      },
      {
        ask: 'Jesus stops under his tree. “Zacchaeus, make haste, and come down; for to day I must abide at thy house.” Now what?',
        options: [
          { say: 'Keep still and be a bird', then: '“Coo,” says the tree. It does not fool anyone. The whole street is looking up, and Jesus is still there, waiting.' },
          { say: 'Climb down and take him home', then: 'Down he comes in a shower of leaves, and he could not be happier. Out of all the houses in Jericho, Jesus has picked his.' },
          { say: 'Explain that the house is a mess', then: 'The house really is a mess. There are money bags on all the chairs. But Jesus did say today, and nobody can stay up a tree forever.' },
        ],
      },
      {
        ask: 'Zacchaeus has Jesus for a guest, and people outside are grumbling about it. He stands up. What does he do?',
        options: [
          { say: 'Give half of it all to the poor', then: 'Half of everything, to the poor. And anyone he has cheated will get it back four times over. Under the window, somebody starts counting on his fingers.' },
          { say: 'Say he was never up a tree', then: 'He was never up a tree, he tells everyone. There is a leaf in his hair. He takes it out, looks at it, and starts again.' },
          { say: 'Pass the bread around again', then: 'Everyone would like more bread. It goes around twice. But he stays on his feet, turning his cup, because bread is not what he got up to talk about.' },
        ],
      },
    ],
    truth: 'Zacchaeus came down fast and welcomed Jesus with joy. Then he stood up and promised half of his goods to the poor, and four times over to anyone he had cheated. “This day is salvation come to this house,” said Jesus. He had come “to seek and to save that which was lost.”',
    level: 1,
  },
  // true way: 1, 3, 2
  {
    title: 'David and his very big problem',
    ref: '1 Samuel 17:1-50',
    start: 'You are a soldier in the valley of Elah. Every morning and every evening for forty days, a giant called Goliath has come out to shout at your whole army, and nobody has gone down to him. Today a shepherd boy turns up with bread and ten cheeses.',
    steps: [
      {
        ask: 'Out comes Goliath, shouting. The whole army runs. What does the boy David do?',
        options: [
          { say: 'Tell the king that he will fight', then: '“Thou art but a youth,” says King Saul. So David tells him about the lion. Then he tells him about the bear.' },
          { say: 'Offer Goliath some cheese', then: 'It is good cheese, and David holds it up high. Goliath goes on shouting. Some problems are too big for cheese.' },
          { say: 'Go home to the sheep', then: 'David gets as far as the first hill. Sheep are nice and quiet. But he can hear the shouting from here, and he turns around.' },
        ],
      },
      {
        ask: 'Nobody else will go. King Saul straps his own armor onto David, helmet and all. What does David do?',
        options: [
          { say: 'Wear it', then: 'Clank. David takes one step and the helmet turns around on his head. It is dark in there, and it smells of king. He takes it all off to find the way out.' },
          { say: 'Ask for a smaller size', then: 'They look for smaller armor. The smallest they have would fit a cow. David says thank you, and means it, and climbs back out.' },
          { say: 'Take it off and go to the brook', then: '“I cannot go with these,” says David. He goes down to the brook and picks out five smooth stones. You can hear them click in his bag.' },
        ],
      },
      {
        ask: 'Down goes David, with a sling and five smooth stones. “Am I a dog?” roars Goliath. What does David do?',
        options: [
          { say: 'Tell him to sit', then: '“Sit,” says David. It works on every dog he knows. Goliath does not sit. But for a moment he does look confused.' },
          { say: 'Run straight at him', then: 'For forty days everyone has been running the other way. David runs straight at the giant. One hand goes into his shepherd’s bag, and the sling begins to turn.' },
          { say: 'Look for a bigger stone', then: 'David looks at the stone. He looks at Goliath. He looks at the stone. It will have to do. He has a feeling that this is not about the stone.' },
        ],
      },
    ],
    truth: '“I come to thee in the name of the Lord of hosts,” David said, and he ran to meet the giant. One stone from the sling, and Goliath fell. David had no armor on and no sword in his hand. He had already told everyone why he was not worried: “the battle is the Lord’s.”',
    level: 1,
  },
  // true way: 2, 3, 2. Also: John 11:5
  {
    title: 'Martha’s kitchen',
    ref: 'Luke 10:38-42',
    start: 'You are peeling onions in Martha’s kitchen. It is a hot afternoon, and there is a noise in the street. It is Jesus, and he has friends with him, quite a lot of them, with dust up to their knees. Martha stands at the window, moving her lips. She is counting them.',
    steps: [
      {
        ask: 'All those people, and one pot of lentils. What does Martha do?',
        options: [
          { say: 'Hide until she has swept', then: 'She sweeps the floor. Then she sweeps it again, in case it has changed. Then she has run out of floor, and she opens the door.' },
          { say: 'Ask Jesus in', then: 'She opens the door as wide as it goes. Soon there is a heap of sandals beside it, and Martha is rolling up her sleeves.' },
          { say: 'Add water to the pot', then: 'You both look into the pot. You can see the bottom. She adds water, and an onion, and some hope, and goes to open the door.' },
        ],
      },
      {
        ask: 'Jesus is in the front room, and there is a meal to cook. Where is Martha’s sister Mary?',
        options: [
          { say: 'Asleep in the laundry', then: 'That is not Mary in the laundry. That is the goat, and it should not be in there either.' },
          { say: 'Out buying more onions', then: 'There are plenty of onions in this house. You should know. You are the one who is crying.' },
          { say: 'On the floor, listening to Jesus', then: 'Mary is sitting at his feet with her chin in her hands. She is not holding a spoon. She is not holding anything.' },
        ],
      },
      {
        ask: 'Now four pots are boiling, and Martha has two hands. What does she do?',
        options: [
          { say: 'Bang the pots a little louder', then: 'Bang, clang, bang. It is a kind of message. Martha puts a lot into it, with a big finish on the bread pan. Nobody in the front room speaks pot.' },
          { say: 'Go in and tell Jesus', then: '“Lord, dost thou not care that my sister hath left me to serve alone?” She has forgotten to put down the spoon. A lentil falls on the floor.' },
          { say: 'Start a fifth dish', then: 'It is hard to say how a fifth dish will help. You both stand and look at it. It is a very nice dish.' },
        ],
      },
    ],
    truth: '“Martha, Martha,” said Jesus, “thou art careful and troubled about many things: but one thing is needful.” Mary had sat down to listen to him, and nobody was going to take that away from her. Was he angry with Martha? Another page of the Bible says it plainly: “Jesus loved Martha.”',
  },
  // true way: 3, 1, 1
  {
    title: 'Balaam’s donkey',
    ref: 'Numbers 22:21-35',
    start: 'You are walking behind a donkey. On top sits Balaam, a famous prophet. A king has promised him great honor if he will come and put a curse on God’s people, so off he goes. It is a fine morning. In the middle of the road stands an angel with a sword. Only the donkey can see it.',
    steps: [
      {
        ask: 'Balaam has not noticed a thing. What does the donkey do?',
        options: [
          { say: 'Curtsy', then: 'It is not easy to curtsy with a prophet on your back. Balaam slides forward until he is mostly on her neck.' },
          { say: 'Back up', then: 'Donkeys are not built for going backward. She bumps into you, and you bump into the other servant. It is a slow sort of accident.' },
          { say: 'Turn off into a field', then: 'She walks straight into somebody’s field. Balaam shouts, and hits her, and says that he does not know what has got into her today.' },
        ],
      },
      {
        ask: 'She squeezes by once, and squashes Balaam’s foot. Farther on there is no room at all. What does the donkey do?',
        options: [
          { say: 'Lie down in the road', then: 'Down she goes, like a tent, with Balaam still on her. He is now very angry and very near the ground.' },
          { say: 'Jump over', then: 'She would have to jump with Balaam on top, and she knows to the pound what Balaam weighs. She stays where she is.' },
          { say: 'Pretend to be part of the wall', then: 'She stands against the stones and thinks hard about being a wall. She is the only part of it with ears.' },
        ],
      },
      {
        ask: 'Balaam hits her for the third time. Then the Lord opens the donkey’s mouth. What does she say?',
        options: [
          { say: 'I have done nothing wrong', then: '“What have I done unto thee?” Balaam is so angry that he answers her. There in the road he has an argument with a donkey, and he loses.' },
          { say: 'Hee-haw', then: '“Hee-haw,” says the donkey. Everyone waits. She clears her throat and tries again. She is new to this.' },
          { say: 'You are heavier than you look', then: 'It is true, and it has been on her mind for years. But it is not the main thing that she wants to say. She takes a breath.' },
        ],
      },
    ],
    truth: 'The donkey asked Balaam what she had ever done to him. Then the Lord opened his eyes, and he saw the angel with the sword, and bowed down to the ground. She had turned aside three times, and it had saved his life. “I have sinned,” he told the angel. The Bible does not say if he told the donkey.',
  },
  // true way: 1, 3, 3. Also: Luke 5:18-26
  {
    title: 'The hole in the roof',
    ref: 'Mark 2:1-12',
    start: 'You have one corner of a bed, and three friends have the others. On it lies another friend, who cannot walk. You have carried him right across Capernaum in the heat, because Jesus is in that house there. You can hear his voice. You cannot get in. The doorway is packed with backs.',
    steps: [
      {
        ask: 'Nobody moves, not even for a bed. What do the four of you do?',
        options: [
          { say: 'Go up on the roof', then: 'It is not easy to get a bed onto a roof. There is a bad moment at the corner. Your friend says that he is fine, with his eyes shut tight.' },
          { say: 'Say excuse me', then: 'You say excuse me forty times, and move forward by one sandal. At this rate you will be in by winter. You all look up at the roof.' },
          { say: 'Come back tomorrow', then: 'Your friend says that tomorrow is fine. Honestly. He says it to the sky. The four of you look at him, and then up at the roof.' },
        ],
      },
      {
        ask: 'Now you are up on the roof, and Jesus is right underneath it. How do you get in?',
        options: [
          { say: 'Knock', then: '“It is open,” somebody calls from inside. It is not open. It is a roof.' },
          { say: 'Look for a chimney', then: 'There is no chimney. You go all the way around twice. The only way in is the part that you are standing on.' },
          { say: 'Dig a hole', then: 'You begin with a small hole. Dust comes down on somebody important. You look at the bed, and make the hole bigger. You will fix it later. You all promise.' },
        ],
      },
      {
        ask: 'Down through the hole goes the bed. “Arise, and take up thy bed,” says Jesus. What does your friend do?',
        options: [
          { say: 'Say sorry about the roof', then: 'He is very sorry about the roof, and he tells everyone so. He is halfway around the room before he notices that he is doing it standing up.' },
          { say: 'Ask for a minute', then: 'He looks up at the hole in the roof, and four dusty faces. You all nod so hard that a bit more of the roof comes down.' },
          { say: 'Get up', then: 'He gets up. He rolls up the bed and puts it under his arm, and the crowd that would not let you in moves over to let him out.' },
        ],
      },
    ],
    truth: '“Jesus saw their faith,” the Bible says. That day faith had dust in its hair. “Son, thy sins be forgiven thee,” he told the man. Then he told him to get up, and he did, in front of everyone, and carried his own bed home. They were all amazed. “We never saw it on this fashion,” they said.',
  },
  // true way: 2, 2, 3. Also: Ruth 4:13-17
  {
    title: 'Ruth at the fork in the road',
    ref: 'Ruth 1:6-22',
    start: 'The road out of Moab is white and hot. Naomi is walking home to Bethlehem. Her husband has died, and both her sons. Her sons’ wives, Ruth and Orpah, are walking with her, and there are a great many bags. Now she stops, and wipes her face, and turns to look at them.',
    steps: [
      {
        ask: '“Go, return each to her mother’s house,” says Naomi, and she kisses them. What do they do?',
        options: [
          { say: 'Look very hard at a bird', then: 'Naomi says it again, louder. Ruth and Orpah go on looking at the bird. It is a good bird, but it cannot last forever.' },
          { say: 'Cry, and say that they are coming', then: '“Surely we will return with thee unto thy people.” Now all three of them are crying, and nobody can see the road.' },
          { say: 'Ask who will carry the bags', then: 'Naomi looks at the bags. She had not thought about the bags. She tells them to go home all the same, but she says it more quietly.' },
        ],
      },
      {
        ask: 'Naomi tells them again to go. Orpah kisses her goodbye, and turns back. What does Ruth do?',
        options: [
          { say: 'Wave, and go home too', then: 'Ruth gets as far as the bend. She looks around to wave, and Naomi is so small back there. Ruth’s feet turn around without asking her.' },
          { say: 'Hold on to Naomi', then: 'Ruth puts both arms around her and does not let go. Naomi points out that Orpah has gone home. Ruth has noticed.' },
          { say: 'Follow ten steps behind', then: 'When Naomi stops, Ruth stops. When Naomi walks, Ruth walks. After a mile of this, Naomi sits down on a rock to have it out.' },
        ],
      },
      {
        ask: '“Return thou after thy sister in law,” says Naomi, one last time. What does Ruth say?',
        options: [
          { say: 'That her feet hurt', then: 'Her feet do hurt, and so do Naomi’s. They sit down and rub them, and it is the best rest either of them has had all day. When they stand up, they are both facing the same way.' },
          { say: 'That she is thinking about it', then: 'Ruth thinks about it for as long as it takes to pick up a bag. She puts it on her shoulder and sets off toward Bethlehem.' },
          { say: 'That she is coming, wherever it is', then: '“Whither thou goest, I will go; and where thou lodgest, I will lodge.” Naomi opens her mouth, looks at Ruth’s face, and closes it again.' },
        ],
      },
    ],
    truth: 'Ruth would not leave Naomi. “Thy people shall be my people, and thy God my God.” They came to Bethlehem together, just as the barley harvest was beginning. In time Ruth married there and had a little boy, and Naomi held him in her arms. He grew up to be King David’s grandfather.',
  },
  // true way: 1, 3, 1
  {
    title: 'Rhoda at the gate',
    ref: 'Acts 12:5-17',
    start: 'It is the middle of the night, and you are on your knees in a crowded house. Peter is in prison, in chains, and everyone here is praying for him as hard as they can. You have been at it for hours. Then somebody knocks at the gate, and a girl called Rhoda goes to see who it is.',
    steps: [
      {
        ask: 'She knows that voice. It is Peter, and he is free. What does Rhoda do?',
        options: [
          { say: 'Run in and tell everyone', then: 'Rhoda is so happy that she forgets one thing. Peter is still standing in the street.' },
          { say: 'Open the gate', then: 'Rhoda means to open it. She has her hand on the bolt. Then it hits her who it is, and the next thing she knows, she is indoors, telling everyone.' },
          { say: 'Ask him for the password', then: 'There is no password. Peter tries three of them anyway, to be helpful. By the third, Rhoda is running to tell everyone.' },
        ],
      },
      {
        ask: 'Peter is at the gate, says Rhoda. What do all the people praying for Peter say?',
        options: [
          { say: 'Hush, we are praying', then: '“Hush, we are praying,” they say. “What for?” says Rhoda. “For Peter,” they say. There is a long pause.' },
          { say: 'It must be some other Peter', then: '“It is that Peter,” says Rhoda, and everyone stops to listen. You can hear him knocking from here.' },
          { say: 'You are out of your mind', then: '“Thou art mad,” they tell her. Somebody says that it must be his angel. You have all been asking God for this all night, and nobody thinks of going to look.' },
        ],
      },
      {
        ask: 'Peter is still outside, in the dark, in the cold. What does he do?',
        options: [
          { say: 'Go on knocking', then: 'Knock, knock, knock. Peter has walked out of a prison tonight. He is not going to be stopped by a garden gate.' },
          { say: 'Wait for the gate to open by itself', then: 'The iron gate at the prison did. Peter stands back and gives this one a minute. It is not that sort of gate.' },
          { say: 'Climb over the wall', then: 'Peter gets one leg over. There is a hen on the other side, and she has questions. He climbs down again and lifts his hand to knock.' },
        ],
      },
    ],
    truth: 'At last they opened the gate, and there was Peter, and they were astonished. An angel had walked him out of prison, past all the guards. Rhoda had been right the whole time. God had already answered their prayer, and the answer was standing outside in the street, knocking.',
    level: 3,
  },
  // true way: 3, 1, 3
  {
    title: 'Gideon’s shrinking army',
    ref: 'Judges 7:1-22',
    start: 'You are a soldier in Gideon’s army, camped beside a cold spring. There are thirty-two thousand of you. Down in the valley the enemy is spread out like grasshoppers, too many to count, camels and all. Everyone is trying to stand up straight. Then God speaks to Gideon.',
    steps: [
      {
        ask: '“The people that are with thee are too many,” says God. What does Gideon do?',
        options: [
          { say: 'Check that God did not say too few', then: 'Gideon asks again, very politely. He mentions the camels. It is still too many.' },
          { say: 'Tell everyone to breathe in', then: 'Thirty-two thousand people breathe in. The army does look smaller. Then somebody at the back sneezes.' },
          { say: 'Send home anyone who is scared', then: '“Whosoever is fearful and afraid, let him return.” There is a sort of wind. It is twenty-two thousand people going past you.' },
        ],
      },
      {
        ask: 'Soon there are only ten thousand of you. “The people are yet too many,” says God. Now what?',
        options: [
          { say: 'Take them down for a drink', then: 'Nearly everyone kneels down at the water. Three hundred scoop it up in their hands and lap it like dogs. God picks those.' },
          { say: 'Hide some of them behind a tree', then: 'It is a good tree, but it is not a wide one. There are elbows sticking out on both sides of it, all the way down to the water.' },
          { say: 'Ask who has to be home for supper', then: 'Who has to be home for supper? You would be surprised how many hands go up. You look along the row. One of them is yours.' },
        ],
      },
      {
        ask: 'Now there are three hundred of you, and it is the middle of the night. What does Gideon give you to fight with?',
        options: [
          { say: 'A camel costume', then: 'It takes two people to be a camel. You are the back half. It goes very well until the real camels take an interest.' },
          { say: 'A very big sword', then: 'The sword is so big that you cannot lift it. You drag it. It makes a noise like a plow going over a rock. Gideon says perhaps not.' },
          { say: 'A trumpet, and a jar with a lamp in it', then: 'You hold your trumpet in one hand and your jar in the other, and wait for somebody to bring the swords. “As I do, so shall ye do,” says Gideon.' },
        ],
      },
    ],
    truth: 'In the dark, three hundred men stood all around the camp. They blew their trumpets, broke their jars so that the lamps shone out, and shouted. “And all the host ran, and cried, and fled.” A big army might have said that it had saved itself. Nobody could say that about three hundred men with jars.',
  },
  // true way: 2, 3, 1
  {
    title: 'One sheep short',
    ref: 'Luke 15:3-7',
    start: 'You are a sheep. It has been a good day. There was grass in the morning, and then there was more grass. Now the sun is going down, and the shepherd is counting you all: ninety-seven, ninety-eight, ninety-nine. He stops. He looks behind you. There ought to be a hundred.',
    steps: [
      {
        ask: 'One of you is missing. What does the shepherd do?',
        options: [
          { say: 'Count again, slower', then: 'You hold very still, to help him count. Ninety-nine. Somebody in the middle tries to look like two sheep. It does not work.' },
          { say: 'Go and look for it', then: 'Off he goes, and leaves the ninety-nine of you in the grass. You can hear him calling for a long time, farther and farther away.' },
          { say: 'Say that ninety-nine is plenty', then: 'Ninety-nine is plenty. He says it out loud, to hear how it sounds. It sounds terrible. He is already picking up his stick.' },
        ],
      },
      {
        ask: 'Now it is dark, and the shepherd is out among the thorns, calling and calling. When does he stop looking?',
        options: [
          { say: 'At supper time', then: 'He thinks about bread and cheese. Then he thinks about one small sheep with nobody to follow. Supper can wait.' },
          { say: 'When his sandal breaks', then: 'His sandal breaks. He ties it up with string and limps on. The thorns want his sleeve, and he lets them have it.' },
          { say: 'When he finds it', then: 'Under a bush, behind a rock, somebody says baa. It is a small, wet, angry baa, and it is the best noise he has ever heard.' },
        ],
      },
      {
        ask: 'There is the lost sheep, stuck fast and muddy to the ears. What does the shepherd do?',
        options: [
          { say: 'Put it on his shoulders', then: 'It is not a light sheep, and it smells of pond. He is so happy that he sings all the way home, with two hooves in each hand.' },
          { say: 'Give it a good talking to', then: 'He opens his mouth to begin. The sheep puts its cold nose in his neck. That is the end of the talking to.' },
          { say: 'Point it toward home', then: 'He points toward home. The sheep looks at his finger. It is a sheep. It goes on looking at his finger.' },
        ],
      },
    ],
    truth: 'It is a story that Jesus told. The shepherd looks until he finds the lost one, and carries it home on his shoulders, and calls in all the neighbors: “Rejoice with me; for I have found my sheep which was lost.” That is how glad they are in heaven, said Jesus, when one lost person turns around.',
    level: 1,
  },
  // true way: 2, 3, 3
  {
    title: 'Samuel hears his name',
    ref: '1 Samuel 3:1-21',
    start: 'It is late in the house of God, and the lamp is burning low. It smells of oil and cool stone. The boy Samuel is lying on his mat. Old Eli, the priest, is in bed nearby. His eyes are not good any more. Nothing is moving. Then a voice says, “Samuel.”',
    steps: [
      {
        ask: 'Samuel sits up in the dark. What does he do?',
        options: [
          { say: 'Look under his mat', then: 'There is one beetle under the mat. Samuel does not think that it was the beetle.' },
          { say: 'Run to Eli', then: '“Here am I; for thou calledst me.” Eli opens one eye. “I called not; lie down again.”' },
          { say: 'Pull the blanket over his head', then: 'It is warm under the blanket. But you cannot unhear your own name. Samuel puts his feet on the floor.' },
        ],
      },
      {
        ask: 'Three times the voice calls, and three times Samuel runs to Eli. What does the old man say?',
        options: [
          { say: 'It must have been the lentils', then: 'Samuel thinks about his supper. Lentils have never known his name before.' },
          { say: 'You were dreaming', then: '“You were dreaming,” says Eli, into his pillow. Then he lies there with his eyes open. Three times. In this house. Slowly, he sits up.' },
          { say: 'Tell God that you are listening', then: 'Eli has understood who it is. “Go, lie down,” he says, and next time, “thou shalt say, Speak, Lord; for thy servant heareth.”' },
        ],
      },
      {
        ask: 'So it is God who is calling. Samuel lies down, wide awake. “Samuel, Samuel.” What does he do?',
        options: [
          { say: 'Say that Eli is over there', then: 'Eli is over there, he says. It is what he tells all the visitors. But this one has not come to see Eli.' },
          { say: 'Hold his breath', then: 'Samuel holds his breath for as long as he can, which is not long. It all comes out at once, and the words come out with it.' },
          { say: 'Answer', then: 'His answer comes out smaller than he meant it to. It does not matter. The whole house is quiet, and God begins to speak.' },
        ],
      },
    ],
    truth: '“Speak; for thy servant heareth,” said the boy in the dark, and God told him things. Some were sad, and hard to tell Eli in the morning, but Samuel did not hide them. “And Samuel grew, and the Lord was with him.” In time the whole country knew that he was a prophet.',
  },
  // true way: 3, 2, 2
  {
    title: 'Breakfast on the beach',
    ref: 'John 21:1-14',
    start: 'You have been out fishing all night with Peter and five others, and you have caught nothing. Not one. Your hands are cold, the net smells, and nobody is talking. Now the sky is going gray. Somebody is standing on the beach. It is too far to see who.',
    steps: [
      {
        ask: '“Children, have ye any meat?” he calls. What do you all shout back?',
        options: [
          { say: 'Nearly', then: '“Nearly” is a good word for fishermen. Somebody holds out his hands to show how big it nearly was.' },
          { say: 'The fish are asleep', then: 'The fish are asleep, you explain. So would you be, if you had any sense. The net hangs there, empty, where anyone can see it.' },
          { say: 'No', then: '“No,” you shout. It is a short word, and it takes all seven of you to say it. Strangely, it helps to have it said.' },
        ],
      },
      {
        ask: '“Cast the net on the right side of the ship, and ye shall find,” calls the man on the beach. Now what?',
        options: [
          { say: 'Explain that you do this for a living', then: 'Peter explains about fishing, with both hands. The man on the beach listens to all of it. One by one, you all look over at the right side of the boat.' },
          { say: 'Throw it in one more time', then: 'The net goes down, and the boat tips after it. It is full. All seven of you pull, and you cannot lift it.' },
          { say: 'Ask which side is the right side', then: 'There is a short argument about which side is the right side. Then somebody points out that you have tried the other one all night.' },
        ],
      },
      {
        ask: 'The net is so heavy with fish that nobody can lift it. “It is the Lord,” says a friend. What does Peter do?',
        options: [
          { say: 'Comb his beard', then: 'There is weed in his beard, and something with legs. Peter gets one side tidy. Then he looks at the beach again, and the comb goes into the lake.' },
          { say: 'Put on his coat and jump in', then: 'Most people take a coat off to swim. The boat is going to the very same beach. Peter cannot wait for the boat.' },
          { say: 'Count the fish', then: 'Seven, eight, nine. Peter keeps looking at the beach. He loses his place, and does not even mind.' },
        ],
      },
    ],
    truth: 'Peter jumped in, coat and all. On the beach there was a fire, with fish on it, and bread. “Come and dine,” said Jesus. Nobody asked who he was. They knew. He had died, and he was risen, and he had made them breakfast. Somebody did count the fish in the end. There were a hundred and fifty-three.',
  },
  // true way: 1, 2, 3. Also: Esther 4:10-17, Esther 7:1-6, Esther 8:3-17
  {
    title: 'Esther goes to see the king',
    ref: 'Esther 5:1-8',
    start: 'You are one of Queen Esther’s maids, in a palace full of marble and whispers. Her people, the Jews, are in terrible danger, and only the king can stop it. But nobody may walk in on the king without being called. It can cost you your life, unless he holds out his golden scepter.',
    steps: [
      {
        ask: 'The king has not sent for her in thirty days. What does Esther do?',
        options: [
          { say: 'Fast for three days, and then go in', then: '“I also and my maidens will fast likewise,” says Esther. That means you. You have never been so hungry, or so proud of anyone.' },
          { say: 'Send him a nice note', then: '“Dear King, are you busy?” You all read Esther’s note. It does not seem to cover everything. She folds it up very small.' },
          { say: 'Hope that he drops in', then: 'Esther sits and watches the door. You all sit and watch the door. Kings do not drop in.' },
        ],
      },
      {
        ask: 'So Esther puts on her royal robes and goes to stand where the king can see her. What does he do?',
        options: [
          { say: 'Ask who let her in', then: 'Nobody let her in. The guards look at their toes. But the king is looking at Esther, and his hand is already reaching for the golden scepter.' },
          { say: 'Hold out the golden scepter', then: 'Everybody in the room breathes out. Esther walks all the way up to it, and touches the top. “What wilt thou, queen Esther?” says the king.' },
          { say: 'Look very busy with a scroll', then: 'The scroll is upside down. Everyone can see that it is upside down. The king looks at Esther over the top of it, and puts it away.' },
        ],
      },
      {
        ask: 'She can have anything, says the king, “to the half of the kingdom.” What does Esther ask for?',
        options: [
          { say: 'Half of the kingdom', then: 'They send for a map. Which half? It will take all afternoon, and one half is mostly desert. It is not what Esther came for.' },
          { say: 'A lighter crown', then: 'The crown does slip. But nobody walks in here and risks everything over a hat.' },
          { say: 'That he come to dinner', then: 'Nobody expected that. You run to tell the kitchen. The king comes, and it goes well, and so Esther asks him to dinner again the next day.' },
        ],
      },
    ],
    truth: 'At the second dinner Esther told the king everything: “let my life be given me at my petition, and my people at my request.” He listened, and her people were saved. Mordecai, who had brought her up, had wondered if she was made queen “for such a time as this.” She was.',
  },
  // true way: 2, 2, 1. Also: Luke 10:25-29
  {
    title: 'The road to Jericho',
    ref: 'Luke 10:30-37',
    start: 'The road from Jerusalem down to Jericho is steep and lonely, with a big rock at every bend. A man has been robbed here. He is lying in the dust, hurt, and he cannot get up. It is hot. There is one fly. Then he hears sandals on the stones. Somebody is coming, and it is a priest.',
    steps: [
      {
        ask: 'The priest sees him lying there. What does the priest do?',
        options: [
          { say: 'Say that somebody ought to help', then: 'Somebody ought to help, says the priest, quite loudly. He looks up the road, and down the road, for somebody. It is a very empty road.' },
          { say: 'Walk by on the other side', then: 'The priest goes past on the far edge of the road, looking hard at a cliff. His sandals get quieter, and then there is only the fly.' },
          { say: 'Stop', then: 'The priest does stop, with one hand half out. Then he thinks of how late it is, and who is waiting, and he is walking again before he has decided to.' },
        ],
      },
      {
        ask: 'A Levite goes by on the far side too. Then comes a Samaritan. People here do not like Samaritans. What does he do?',
        options: [
          { say: 'Mind his own business', then: 'The Samaritan gets four steps past. It is odd how loud a quiet road can be. He turns around.' },
          { say: 'Kneel down beside him', then: 'The Samaritan pours on oil, and wine, and ties up the cuts with strips of cloth. It looks a lot like the cloth of his own good shirt.' },
          { say: 'Ask the man where he is from', then: '“Where are you from?” says the Samaritan. The man cannot answer. It turns out not to matter.' },
        ],
      },
      {
        ask: 'There is one hurt man, one donkey, and a long way to the inn. What does the Samaritan do?',
        options: [
          { say: 'Put the man on the donkey, and walk', then: 'It is hot, and he walks. At the inn he takes care of the man. In the morning he pays the bill, and says that he will pay for the rest when he comes back.' },
          { say: 'Put both of them on the donkey', then: 'The donkey sits down. The Samaritan gets off again, and says sorry to the donkey.' },
          { say: 'Ride ahead for help', then: 'The Samaritan gets on the donkey. He looks down at the man. He gets off again. However he does it, he is the wrong one to be riding.' },
        ],
      },
    ],
    truth: 'Jesus told this story to a man who had asked him, “And who is my neighbour?” At the end Jesus asked him which of the three had been a neighbor to the man who was hurt. “He that shewed mercy on him,” said the man. “Go, and do thou likewise,” said Jesus.',
    level: 1,
  },
  // true way: 3, 3, 1
  {
    title: 'Noah waits for the dove',
    ref: 'Genesis 8:1-19',
    start: 'You are on the ark, and you have been on it for months. The rain has stopped. One day there was a bump, and now nothing rocks. It is dark in here, and it smells of everybody. Noah opens the window that he made. There is sky, and water, and the very tops of some mountains.',
    steps: [
      {
        ask: 'Is there any dry land to live on yet? How does Noah find out?',
        options: [
          { say: 'Put one foot out', then: 'It is a long way down, and then it is wet. Noah dries his foot and thinks about birds.' },
          { say: 'Ask the elephant to look', then: 'The elephant is happy to help. The window is smaller than the elephant. Everyone stands there for a moment, and then the elephant goes back to its place.' },
          { say: 'Send out a raven', then: 'The raven flies to and fro, and to and fro, and tells nobody anything. Ravens are like that.' },
        ],
      },
      {
        ask: 'Next Noah sends a dove. She finds nowhere to land, and comes back tired. What does he do?',
        options: [
          { say: 'Ask her what she saw', then: 'The dove tells him all about it. Nobody here speaks dove, but it sounds as if there was a lot of water in it.' },
          { say: 'Tell her to go and look again', then: 'The dove looks at him. She has very round eyes. Noah says that next week would be fine.' },
          { say: 'Reach out and bring her in', then: 'Noah holds the dove in both hands until she is warm. Then he waits seven more days. You had not known that days were so long.' },
        ],
      },
      {
        ask: 'Seven days later the dove goes out again. It gets late. Then there are wings at the window. What has she got?',
        options: [
          { say: 'An olive leaf', then: 'It is one small leaf, and it is green. It goes from hand to hand, all around the ark. Nobody can stop smelling it.' },
          { say: 'A fish', then: 'That is the pelican at the window. It is his own fish, and he would like everyone to know it.' },
          { say: 'Nothing, but she looks pleased', then: 'The dove looks very pleased, and will not say why. Noah holds out his hand and waits, and at last she puts something small and green in it.' },
        ],
      },
    ],
    truth: 'The dove came back in the evening, “and, lo, in her mouth was an olive leaf.” So Noah knew that the water was going down. He waited seven more days and sent her out again, and this time she did not come back. She had found a place of her own. In the end everyone came out, right down to the snails.',
    level: 1,
  },
  // true way: 1, 1, 2
  {
    title: 'Night shift at Bethlehem',
    ref: 'Luke 2:8-20',
    start: 'It is night in the fields outside Bethlehem, and cold enough to see your breath. You are a shepherd. You have your back against a warm sheep, and it is your turn to stay awake. Nothing ever happens out here. You have been telling people that for years.',
    steps: [
      {
        ask: 'Then there is light all around you, and an angel. What do you all do?',
        options: [
          { say: 'Be terrified', then: 'You are all terrified, even the big one who is not afraid of wolves. “Fear not,” says the angel, “for, behold, I bring you good tidings of great joy, which shall be to all people.”' },
          { say: 'Count the sheep', then: 'It is what shepherds do when they are nervous. You get as far as four, and start again. “Fear not,” says the angel.' },
          { say: 'Pretend to be a sheep', then: 'You go down on your hands and knees. The sheep beside you is not fooled, and neither is the angel. “Fear not.”' },
        ],
      },
      {
        ask: '“Unto you is born this day in the city of David a Saviour.” Then the sky is full of angels, praising God. Now what?',
        options: [
          { say: 'Go to Bethlehem this minute', then: '“Let us now go even unto Bethlehem, and see this thing.” You run. You have not run since you were ten. Somebody has a lamb under his arm, and does not know why.' },
          { say: 'Wait until it is light', then: 'You all agree that it would be sensible to wait. You lie down. It is very quiet. Then somebody says, “Well?”' },
          { say: 'Talk about who stays with the sheep', then: 'You look at the sheep. They were here. They saw it too. They seem to think that you should all go.' },
        ],
      },
      {
        ask: 'You find Mary, and Joseph, and the baby lying in a manger, just as you were told. What do you do after that?',
        options: [
          { say: 'Leave them your best sheepskin', then: 'It smells of sheep, but it is warm, and it is the nicest thing you own. Then you go out into the street, and find that you cannot stop talking.' },
          { say: 'Tell everyone you meet', then: 'You tell a baker, and a man with a bucket, and a man who was asleep until you told him. “And all they that heard it wondered.”' },
          { say: 'Keep it to yourselves', then: 'You keep it to yourselves as far as the corner. There is a man there with a lamp. He says good evening. It all comes out at once.' },
        ],
      },
    ],
    truth: 'The shepherds saw the baby in the manger, and told everyone. Then they went back to the same field and the same sheep, “glorifying and praising God for all the things that they had heard and seen.” And Mary kept all these things, “and pondered them in her heart.”',
    level: 1,
  },
  // true way: 1, 2, 2. Also: Exodus 3:13-22, Exodus 4:1-20
  {
    title: 'Moses and the burning bush',
    ref: 'Exodus 3:1-12',
    start: 'Out past the far side of the desert, Moses is minding his father-in-law’s sheep. There is hot rock, and wind, and the sound of chewing. Nothing has happened here for years. Then he sees a bush on fire. He waits for it to burn up. It burns, and burns, and it is still a bush.',
    steps: [
      {
        ask: 'The fire does the bush no harm at all. What does Moses do?',
        options: [
          { say: 'Go and take a closer look', then: '“I will now turn aside, and see this great sight, why the bush is not burnt.” Moses only means to be a minute.' },
          { say: 'Run and get water', then: 'Moses has one small water skin. He stands there holding it. It does not look like a fire that needs putting out.' },
          { say: 'Ask the sheep if they see it too', then: 'The sheep look at the bush. Then they go back to the grass. It does not seem to be for them.' },
        ],
      },
      {
        ask: '“Moses, Moses.” God is calling him, out of the fire. What does Moses do?',
        options: [
          { say: 'Look around for the other Moses', then: 'There is nobody here but sheep, and not one of them is called Moses. It will have to be him.' },
          { say: 'Say that he is here', then: '“Here am I,” says Moses. And God says, “Put off thy shoes from off thy feet, for the place whereon thou standest is holy ground.” Moses hides his face.' },
          { say: 'Hide behind a sheep', then: 'It is a small sheep, and it keeps walking. People have tried to hide from God behind bigger things, and that did not work either.' },
        ],
      },
      {
        ask: 'God has heard his people crying in Egypt. “I will send thee unto Pharaoh.” What does Moses say?',
        options: [
          { say: 'That the sheep need him', then: 'The sheep need him, says Moses, and turns to point at them. They are fine. One of them is eating his lunch.' },
          { say: 'That he is nobody special', then: '“Who am I, that I should go unto Pharaoh?” God does not give Moses a list of the things that he is good at. God says, “Certainly I will be with thee.”' },
          { say: 'That next year would be better', then: 'Moses has a lot to do first, and he counts it up on his fingers. It comes to sheep.' },
        ],
      },
    ],
    truth: 'Moses found more reasons not to go. Nobody would believe him. He was slow at talking. God had an answer for every one: “I will be with thy mouth, and teach thee what thou shalt say.” So Moses went, with his family, a donkey and a stick, and God brought the people out of Egypt.',
    level: 1,
  },
  // true way: 2, 1, 2. Also: Matthew 14:19-21
  {
    title: 'The boy with five loaves',
    ref: 'John 6:1-14',
    start: 'The grass is warm, and there is a lot of it. You are sitting on a hillside with more than five thousand people. You all came to see Jesus, and nobody thought about dinner. Now the sun is getting low. A boy near you has a small bag that smells of fish.',
    steps: [
      {
        ask: '“Whence shall we buy bread, that these may eat?” Jesus asks Philip. What does Philip do?',
        options: [
          { say: 'Say that nobody is hungry', then: 'Nobody is hungry, says Philip. A stomach answers him. Then another one. It goes all the way up the hill, like frogs.' },
          { say: 'Do the math', then: 'Philip counts on his fingers, and then on Andrew’s. Two hundred pennyworth of bread, and it would not give everyone even a little.' },
          { say: 'Look around for a bakery', then: 'Philip goes to look for a bakery. There is grass. Behind the grass there is more grass. It is the side of a mountain.' },
        ],
      },
      {
        ask: 'Andrew has found a boy with five barley loaves and two small fish. What does Andrew do?',
        options: [
          { say: 'Tell Jesus about it', then: '“But what are they among so many?” says Andrew. It had sounded better in his head. Jesus tells them to have everyone sit down.' },
          { say: 'Cut them up very small', then: 'Andrew works it out. Everybody gets one crumb, and for some people it will be a fish crumb. He puts the knife away.' },
          { say: 'Tell the boy to hide them', then: 'It is too late to hide them. You can smell those fish from here, and five thousand heads have just turned around.' },
        ],
      },
      {
        ask: 'Everyone sits down. Jesus gives thanks for the bread and the fish, and they start along your row. What do you do?',
        options: [
          { say: 'Take one crumb, to be polite', then: 'You take one crumb. So does the man beside you, and so does his wife. The loaf comes back as big as it was. You look at it. You take a proper piece.' },
          { say: 'Eat as much as you want', then: 'You eat until you are full, and so does everyone, and there is more coming. One by one, people stop chewing and look at each other.' },
          { say: 'Put some up your sleeve for later', then: 'There is no need. There is more coming. There is a lot more coming. Your sleeve smells of fish until summer.' },
        ],
      },
    ],
    truth: 'Jesus gave thanks for five loaves and two small fish, and the whole hillside ate until it was full. “Gather up the fragments that remain,” he said, “that nothing be lost.” The leftovers filled twelve baskets. And it had all begun with one boy’s dinner.',
    level: 1,
  },
  // true way: 1, 1, 3
  {
    title: 'Naaman and the muddy river',
    ref: '2 Kings 5:1-16',
    start: 'You look after the horses of Naaman, a great general, who has a skin disease that nobody can cure. His wife’s little maid is from Israel, and she says that a prophet there could make him well. So here you all are, with a heap of silver and gold, at a plain front door.',
    steps: [
      {
        ask: 'The prophet Elisha sends out a message: “Go and wash in Jordan seven times.” What does Naaman do?',
        options: [
          { say: 'Go off in a rage', then: '“Are not Abana and Pharpar, rivers of Damascus, better than all the waters of Israel?” They are lovely rivers. Naaman talks about them for two miles.' },
          { say: 'Ask for something harder', then: 'A mountain, perhaps, or a lion. Naaman has brought his good sword. No, says the messenger. It is only the river.' },
          { say: 'Ask if five times would do', then: 'No. It is seven. Naaman is a general, and he is used to being the one who says the number.' },
        ],
      },
      {
        ask: 'You are all going home, fast, in a cloud of dust. What do Naaman’s servants do?',
        options: [
          { say: 'Ask him, kindly, to try it', then: '“If the prophet had bid thee do some great thing, wouldest thou not have done it?” It goes quiet. Then Naaman tells you to turn the horses around.' },
          { say: 'Look hard at the horses', then: 'Nobody has ever looked at a horse so hard. The horse begins to worry. Somebody is going to have to say something.' },
          { say: 'Take a wrong turn on purpose', then: 'You turn left, and left again. Naaman says that this is not the way to Damascus. No, you say, it is not. And there is the river.' },
        ],
      },
      {
        ask: 'So here is the Jordan, brown and slow, and everyone is watching. How many times does Naaman go under?',
        options: [
          { say: 'None, just one toe', then: 'It is cold. Naaman takes his toe out and looks at it. It is a very clean toe. That leaves the rest of him.' },
          { say: 'Six', then: 'Naaman stands there, dripping. You all count again. You hold up one more finger, as kindly as you can.' },
          { say: 'Seven', then: 'Down he goes, and up he comes, with weed on his ears, and you all count out loud. The seventh time he looks at his hands, and he does not say anything at all.' },
        ],
      },
    ],
    truth: 'Naaman went under seven times, “and his flesh came again like unto the flesh of a little child, and he was clean.” He drove back to thank Elisha, who would not take a single coin for it. All of it began with one little girl, a long way from home, who told somebody what she knew.',
  },
  // true way: 3, 2, 3
  {
    title: 'Following the star',
    ref: 'Matthew 2:1-12',
    start: 'You carry the bags for some wise men from the east. They have seen a star, and they have not been sensible since. It has been a very long walk. There is sand in the bread. Tonight there are lights ahead at last, and a great wall, and a gate. It is Jerusalem.',
    steps: [
      {
        ask: 'The wise men are looking for a king who has just been born. What do they do?',
        options: [
          { say: 'Follow a nice smell', then: 'The smell belongs to a baker. He is not a king, but you all get a bun, and it is the first bread in a long time without sand in it.' },
          { say: 'Try the biggest palace', then: 'There is a king in the palace, but he is not new, and he does not like the sound of this at all. He asks a great many questions.' },
          { say: 'Ask everyone in Jerusalem', then: '“Where is he that is born King of the Jews?” The street goes quiet. There is a king here already, and now he has heard about it too.' },
        ],
      },
      {
        ask: 'Try Bethlehem, they are told. Off you go in the dark, and there is the star, right over a house. Now what?',
        options: [
          { say: 'Unroll the star charts to be sure', then: 'They hold down the corners with stones and argue about the angle. It is some time before anybody looks up. The star is right there.' },
          { say: 'Be very happy, and go in', then: 'They rejoice “with exceeding great joy.” You have carried their bags all this way, and you had no idea that they could dance.' },
          { say: 'Argue about who should knock', then: 'Who should knock? Each of them has a good reason why it should be somebody else. In the end the door opens by itself. You have not been as quiet as you thought.' },
        ],
      },
      {
        ask: 'Inside is a young child with Mary his mother. What do the wise men do?',
        options: [
          { say: 'Tell him all about the journey', then: 'They begin with the sand. Then they look at him, and one by one they forget what they were going to say.' },
          { say: 'Find that they have the wrong bag', then: 'There is a silence, and everyone turns to look at you. You look in the other bag. There are the presents, under the bread.' },
          { say: 'Kneel, and open their treasures', then: 'Gold, and frankincense, and myrrh. These are the most important people you have ever met, and they are all down on the floor.' },
        ],
      },
    ],
    truth: 'The wise men “fell down, and worshipped him,” and gave him gold, and frankincense, and myrrh. King Herod had told them to come back and say where the child was. But God warned them in a dream not to, and “they departed into their own country another way.”',
    level: 1,
  },
  // true way: 2, 2, 2
  {
    title: 'Elijah and the still small voice',
    ref: '1 Kings 19:1-21',
    start: 'Elijah is a brave man, and today he has run out of brave. The queen is after him. He has walked a whole day into the wilderness, and now he is lying under a juniper tree, on hot sand, in a small patch of shade. “It is enough,” he tells God. Then he falls asleep.',
    steps: [
      {
        ask: 'An angel wakes him. There is warm bread on the coals, and a jar of water. What does Elijah do?',
        options: [
          { say: 'Say that he is not hungry', then: 'Elijah is not hungry, he says. The bread goes on smelling like bread. He holds out for about as long as you would.' },
          { say: 'Eat, and go back to sleep', then: 'Elijah does not even say good morning. The angel lets him sleep, and then wakes him up for more: “The journey is too great for thee.”' },
          { say: 'Save it for later', then: 'Elijah puts the bread in his bag and lies down. He can smell it from there. He takes the bread out of his bag.' },
        ],
      },
      {
        ask: 'Elijah walks forty days, to a cave in the mountain of God. “What doest thou here, Elijah?” God asks. What does he say?',
        options: [
          { say: 'That he is just looking around', then: 'Elijah looks around. It is a cave. It does not take long. He tries again.' },
          { say: 'That he is the only one left', then: '“I, even I only, am left.” Elijah has been saying it to himself for forty days. Out loud, it sounds very small.' },
          { say: 'That it was a long walk', then: 'It was a very long walk. Elijah holds up what is left of his sandals. But nobody goes that far to talk about sandals.' },
        ],
      },
      {
        ask: 'A wind breaks the rocks. Then the ground shakes. Then there is fire. Where is God in all of it?',
        options: [
          { say: 'In the wind', then: 'The wind could move a mountain, and it goes howling past. God is not in it. Elijah waits.' },
          { say: 'In a still small voice', then: 'It comes after the fire, so quiet that Elijah nearly misses it. He pulls his cloak over his face, and goes to stand at the mouth of the cave.' },
          { say: 'In the fire', then: 'The fire is very bright, and it roars. God is not in it. It burns down, and goes out, and then it is quiet. It is very quiet.' },
        ],
      },
    ],
    truth: 'God was not in the wind, or the earthquake, or the fire, “and after the fire a still small voice.” It told Elijah that he was not the only one left. There were seven thousand others. And it sent him to find Elisha, who left his oxen in the field and came with him.',
  },
  // true way: 3, 3, 2. Also: Luke 15:1-3
  {
    title: 'The son who came home',
    ref: 'Luke 15:11-24',
    start: 'A young man has taken his share of his father’s money to a far country and spent it all, mostly on parties. Now there is no money, and no food in all that land, and no friends either. He has a job feeding pigs. It smells just the way you think it does.',
    steps: [
      {
        ask: 'The pigs’ dinner is starting to look good to him. What does he do?',
        options: [
          { say: 'Ask a pig to share', then: 'The pig thinks about sharing. The pig says no. He has to admit that it is the pig’s dinner.' },
          { say: 'Ask the farmer for more pay', then: 'The farmer laughs until he has to hold on to the gate. It is a lonely kind of laugh to stand beside, so far from home.' },
          { say: 'Think of his father’s house', then: 'Even the servants at his father’s house have “bread enough and to spare.” He puts the bucket down. “I will arise and go to my father,” he says, and the pigs look up.' },
        ],
      },
      {
        ask: 'So the young man starts for home. It is a long way, and he practices what to say when he gets there. What is it?',
        options: [
          { say: 'I was robbed by pirates', then: 'He tries it with pirates. By the second day there are more of them, and on the third there is a whale. He lets it go. His father always could tell.' },
          { say: 'I am just in time for supper', then: '“I am just in time for supper.” It is cheerful, but he feels that there should be something in front of it. He works on it for another mile.' },
          { say: 'Make me as one of thy hired servants', then: 'He is “no more worthy to be called thy son,” he tells a tree. He tells a goat. He gets it so that his voice hardly shakes.' },
        ],
      },
      {
        ask: 'He is still a long way off when his father sees him. What does his father do?',
        options: [
          { say: 'Fold his arms and wait', then: 'His father gets one arm folded. That is as far as it goes.' },
          { say: 'Run', then: 'Old men do not run. This one does, down the road with his robe in both hands, and he does not slow down until he has his arms around his son.' },
          { say: 'Ask about the money', then: 'His father is going to. He has the question ready. Then he sees how thin the boy is, and it goes right out of his head.' },
        ],
      },
    ],
    truth: '“When he was yet a great way off, his father saw him, and had compassion, and ran.” The boy never got to the end of his speech. There was a robe, and a ring, and shoes, and a feast. “He was lost, and is found.” Jesus told this story to people who grumbled that he ate with sinners.',
    level: 1,
  },
  // true way: 1, 2, 1. Also: Nehemiah 2:11-20, Nehemiah 3:1-32, Nehemiah 4:1-6
  {
    title: 'Nehemiah’s wall',
    ref: 'Nehemiah 6:1-16',
    start: 'The wall of Jerusalem is a long heap of stones with weeds in it, and the gates are burned black. A man called Nehemiah has come all the way from the king’s palace. For three days he tells nobody why. Tonight he wakes you and a few others, with a finger on his lips.',
    steps: [
      {
        ask: 'It is the middle of the night. What does Nehemiah do?',
        options: [
          { say: 'Ride around the broken wall', then: 'Nehemiah looks at every gap, in the dark. In one place there is so much rubble that the animal he is riding cannot get past. He does not say a word.' },
          { say: 'Write a report about it', then: 'The report is eleven pages long. The first page says that there is no wall. So do the others.' },
          { say: 'Go home to the palace', then: 'There were cushions at the palace. Nehemiah thinks about them for some time. Then he looks at the stars through the hole where the gate should be, and stays.' },
        ],
      },
      {
        ask: '“Let us build up the wall of Jerusalem,” says Nehemiah. Who turns up?',
        options: [
          { say: 'Two builders', then: 'One of the builders has a bad knee. They look at the wall. It goes all the way around the city. They say that they may need some help.' },
          { say: 'Priests, goldsmiths, a man and his daughters', then: 'Perfume makers come too, with very clean hands. Most of these people have never built a wall. A good many begin with the piece in front of their own house.' },
          { say: 'Nobody, because it looks like rain', then: 'It does not rain. People look out of their doors, and see each other looking. Somebody picks up a stone, only to move it.' },
        ],
      },
      {
        ask: 'Up goes the wall. A fox could knock it down, say their enemies. They ask Nehemiah to come and talk. What does he do?',
        options: [
          { say: 'Say that he is busy', then: '“I am doing a great work, so that I cannot come down.” They ask him four times, and four times he says it. By the end you know it by heart.' },
          { say: 'Try it with a fox', then: 'Somebody finds a fox. It walks along the top of the wall, sits down, and has a good scratch. The wall is fine. So is the fox.' },
          { say: 'Go, and take a cake', then: 'Nehemiah gets as far as the gate. He does not like the feel of it. Up on the wall, somebody is shouting for more stones. He turns around, and you get the cake.' },
        ],
      },
    ],
    truth: '“So the wall was finished,” in fifty-two days. Priests had built it, and goldsmiths, and shopkeepers, and one man’s daughters, each with a piece to do. Even the people who had laughed could see what had happened: “this work was wrought of our God.”',
    level: 3,
  },
];
