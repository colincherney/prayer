// Prayer sets in Spanish (added 19 Dec 2026, for people who pray in Spanish).
//
// Everything the Prayer sets screen says has its Spanish here: the 46 prayers, the names of the strands and the
// traditions, the line that says where you are on a strand, and the screen's own buttons. prayers.ts is left exactly
// as it was: it lays the beads out in English, and what it says is looked up here when Spanish is chosen. Anything
// not found is shown in English rather than left blank (tests/labs-beads-spanish.test.cjs checks nothing is missing).
//
// The wording is free of copyright, like the English: the traditional Catholic and Orthodox forms, Bible lines from
// the Reina-Valera of 1909 (with "El Señor" where it has "Jehová"), and Saint Central's own translations of the Book
// of Common Prayer and of Luther's Small Catechism. These are the words Danielle and Bjorn were recorded reading
// (voices.ts): if a prayer's words change here, its two Spanish recordings have to be made again.

import { MYSTERIES, PRAYERS, SORROWS, type MysterySet, type PrayerKey, type Strand, type TraditionId } from './prayers';
import type { Lang } from './voices';

/* ------------------------------ the prayers ------------------------------ */

export const PRAYERS_ES: Record<PrayerKey, { name: string; from: string; text: string }> = {
  signCross: {
    name: 'La señal de la cruz',
    from: 'Tradicional',
    text: 'En el nombre del Padre, y del Hijo, y del Espíritu Santo. Amén.',
  },
  ourFather: {
    name: 'Padre nuestro',
    from: 'Mateo 6, redacción tradicional',
    text:
      'Padre nuestro, que estás en los cielos, santificado sea tu nombre; venga a nosotros tu reino; hágase tu ' +
      'voluntad, así en la tierra como en el cielo. El pan nuestro de cada día dánosle hoy; y perdónanos nuestras ' +
      'deudas, así como nosotros perdonamos a nuestros deudores; y no nos dejes caer en la tentación, mas líbranos ' +
      'del mal. Amén.',
  },
  lordsPrayer: {
    name: 'La oración del Señor',
    from: 'Mateo 6, Reina-Valera 1909',
    text:
      'Padre nuestro que estás en los cielos, santificado sea tu nombre. Venga tu reino. Sea hecha tu voluntad, ' +
      'como en el cielo, así también en la tierra. Danos hoy nuestro pan cotidiano. Y perdónanos nuestras deudas, ' +
      'como también nosotros perdonamos a nuestros deudores. Y no nos metas en tentación, mas líbranos del mal; ' +
      'porque tuyo es el reino, y el poder, y la gloria, por todos los siglos. Amén.',
  },
  gloryBe: {
    name: 'Gloria',
    from: 'Tradicional',
    text:
      'Gloria al Padre, y al Hijo, y al Espíritu Santo. Como era en el principio, ahora y siempre, por los siglos ' +
      'de los siglos. Amén.',
  },
  jesus: {
    name: 'La oración de Jesús',
    from: 'Tradicional, de Lucas 18',
    text: 'Señor Jesucristo, Hijo de Dios, ten piedad de mí, pecador.',
  },
  creed: {
    name: 'El Credo de los Apóstoles',
    from: 'Tradicional',
    text:
      'Creo en Dios, Padre todopoderoso, Creador del cielo y de la tierra; y en Jesucristo, su único Hijo, nuestro ' +
      'Señor, que fue concebido por obra y gracia del Espíritu Santo, nació de Santa María Virgen, padeció bajo el ' +
      'poder de Poncio Pilato, fue crucificado, muerto y sepultado; descendió a los infiernos, al tercer día ' +
      'resucitó de entre los muertos, subió a los cielos y está sentado a la derecha de Dios, Padre todopoderoso; ' +
      'desde allí ha de venir a juzgar a los vivos y a los muertos. Creo en el Espíritu Santo, la santa Iglesia ' +
      'católica, la comunión de los santos, el perdón de los pecados, la resurrección de la carne y la vida ' +
      'perdurable. Amén.',
  },
  hailMary: {
    name: 'Ave María',
    from: 'Tradicional',
    text:
      'Dios te salve, María, llena eres de gracia; el Señor es contigo. Bendita tú eres entre todas las mujeres, y ' +
      'bendito es el fruto de tu vientre, Jesús. Santa María, Madre de Dios, ruega por nosotros, pecadores, ahora y ' +
      'en la hora de nuestra muerte. Amén.',
  },
  holyQueen: {
    name: 'La Salve',
    from: 'Tradicional',
    text:
      'Dios te salve, Reina y Madre de misericordia, vida, dulzura y esperanza nuestra; Dios te salve. A ti ' +
      'llamamos los desterrados hijos de Eva; a ti suspiramos, gimiendo y llorando en este valle de lágrimas. Ea, ' +
      'pues, Señora, abogada nuestra, vuelve a nosotros esos tus ojos misericordiosos; y después de este destierro, ' +
      'muéstranos a Jesús, fruto bendito de tu vientre. Oh clemente, oh piadosa, oh dulce Virgen María. Ruega por ' +
      'nosotros, Santa Madre de Dios, para que seamos dignos de alcanzar las promesas de nuestro Señor Jesucristo. ' +
      'Amén.',
  },
  angelOfGod: {
    name: 'Ángel de Dios',
    from: 'Tradicional',
    text:
      'Ángel de Dios, que eres mi custodio, pues la bondad divina me ha encomendado a ti, ilumíname, guárdame, ' +
      'defiéndeme y gobiérname. Amén.',
  },
  memorare: {
    name: 'Acordaos',
    from: 'Tradicional',
    text:
      'Acordaos, oh piadosísima Virgen María, que jamás se ha oído decir que ninguno de los que han acudido a ' +
      'vuestra protección, implorando vuestro auxilio y reclamando vuestro socorro, haya sido desamparado. Animado ' +
      'por esta confianza, a Vos también acudo, oh Madre, Virgen de las vírgenes; y gimiendo bajo el peso de mis ' +
      'pecados, me atrevo a comparecer ante vuestra presencia soberana. Oh Madre de Dios, no desechéis mis ' +
      'súplicas; antes bien, escuchadlas y acogedlas benignamente. Amén.',
  },
  animaChristi: {
    name: 'Alma de Cristo',
    from: 'Tradicional (el Anima Christi)',
    text:
      'Alma de Cristo, santifícame. Cuerpo de Cristo, sálvame. Sangre de Cristo, embriágame. Agua del costado de ' +
      'Cristo, lávame. Pasión de Cristo, confórtame. Oh buen Jesús, óyeme. Dentro de tus llagas, escóndeme. No ' +
      'permitas que me aparte de ti. Del maligno enemigo, defiéndeme. En la hora de mi muerte, llámame, y mándame ' +
      'ir a ti, para que con tus santos te alabe por los siglos de los siglos. Amén.',
  },
  comeHolySpirit: {
    name: 'Ven, Espíritu Santo',
    from: 'Tradicional',
    text:
      'Ven, Espíritu Santo, llena los corazones de tus fieles y enciende en ellos el fuego de tu amor. Envía tu ' +
      'Espíritu y serán creados, y renovarás la faz de la tierra.',
  },
  contrition: {
    name: 'Acto de contrición',
    from: 'Tradicional',
    text:
      'Señor mío Jesucristo, Dios y hombre verdadero, Creador, Padre y Redentor mío; por ser Vos quien sois, bondad ' +
      'infinita, y porque os amo sobre todas las cosas, me pesa de todo corazón haberos ofendido; también me pesa ' +
      'porque podéis castigarme con las penas del infierno. Ayudado de vuestra divina gracia, propongo firmemente ' +
      'nunca más pecar, confesarme y cumplir la penitencia que me fuere impuesta. Amén.',
  },
  stMichael: {
    name: 'Oración a San Miguel',
    from: 'Tradicional (papa León XIII, 1886)',
    text:
      'San Miguel Arcángel, defiéndenos en la batalla; sé nuestro amparo contra la perversidad y las asechanzas del ' +
      'demonio. Reprímale Dios, pedimos suplicantes; y tú, Príncipe de la milicia celestial, arroja al infierno con ' +
      'el divino poder a Satanás y a los demás espíritus malignos que andan dispersos por el mundo para la ' +
      'perdición de las almas. Amén.',
  },
  gloryToThee: {
    name: 'Gloria a ti',
    from: 'Tradicional',
    text: 'Gloria a ti, Dios nuestro, gloria a ti.',
  },
  heavenlyKing: {
    name: 'Rey celestial',
    from: 'Tradicional',
    text:
      'Rey celestial, Consolador, Espíritu de verdad, que estás en todo lugar y lo llenas todo; tesoro de bienes y ' +
      'dador de vida: ven y habita en nosotros, purifícanos de toda mancha y salva nuestras almas, tú que eres ' +
      'bueno.',
  },
  trisagion: {
    name: 'El Trisagio',
    from: 'Tradicional. Se dice tres veces',
    text: 'Santo Dios, Santo Fuerte, Santo Inmortal, ten piedad de nosotros.',
  },
  gloryNowAndEver: {
    name: 'Gloria, ahora y siempre',
    from: 'Tradicional',
    text: 'Gloria al Padre, y al Hijo, y al Espíritu Santo, ahora y siempre, y por los siglos de los siglos. Amén.',
  },
  holyTrinity: {
    name: 'Santísima Trinidad',
    from: 'Tradicional',
    text:
      'Santísima Trinidad, ten piedad de nosotros. Señor, purifícanos de nuestros pecados. Soberano, perdona ' +
      'nuestras transgresiones. Santo, visítanos y sana nuestras dolencias, por amor de tu Nombre.',
  },
  mercyThrice: {
    name: 'Señor, ten piedad',
    from: 'Tradicional',
    text: 'Señor, ten piedad. Señor, ten piedad. Señor, ten piedad.',
  },
  inTheName: {
    name: 'En el Nombre de Dios',
    from: 'Tradicional',
    text: 'En el Nombre de Dios, Padre, Hijo y Espíritu Santo. Amén.',
  },
  makeSpeed: {
    name: 'Oh Dios, ven pronto a salvarnos',
    from: 'Libro de Oración Común, 1662. Traducción de Saint Central',
    text:
      'Oh Dios, ven pronto a salvarnos. Oh Señor, apresúrate a socorrernos. Gloria al Padre, y al Hijo, y al ' +
      'Espíritu Santo; como era en el principio, ahora y siempre, por los siglos de los siglos. Amén.',
  },
  trisagionWest: {
    name: 'El Trisagio',
    from: 'Tradicional',
    text: 'Santo Dios, Santo y Poderoso, Santo e Inmortal, ten piedad de nosotros.',
  },
  blessTheLord: {
    name: 'Bendigamos al Señor',
    from: 'Libro de Oración Común',
    text: 'Bendigamos al Señor. Demos gracias a Dios.',
  },
  purity: {
    name: 'Colecta por la pureza',
    from: 'Libro de Oración Común, 1662. Traducción de Saint Central',
    text:
      'Dios todopoderoso, para quien todos los corazones están abiertos, todos los deseos son conocidos y ningún ' +
      'secreto se halla encubierto: purifica los pensamientos de nuestros corazones por la inspiración de tu Santo ' +
      'Espíritu, para que te amemos perfectamente y engrandezcamos dignamente tu santo Nombre; por Cristo nuestro ' +
      'Señor. Amén.',
  },
  lightenDarkness: {
    name: 'Ilumina nuestras tinieblas',
    from: 'Libro de Oración Común, 1662. Traducción de Saint Central',
    text:
      'Ilumina nuestras tinieblas, te suplicamos, oh Señor; y por tu gran misericordia defiéndenos de todos los ' +
      'peligros y riesgos de esta noche; por amor de tu único Hijo, nuestro Salvador Jesucristo. Amén.',
  },
  chrysostom: {
    name: 'Oración de San Crisóstomo',
    from: 'Libro de Oración Común, 1662. Traducción de Saint Central',
    text:
      'Dios todopoderoso, que nos has dado la gracia de presentarte ahora, unánimes, nuestras súplicas comunes; y ' +
      'que prometes que, cuando dos o tres estén reunidos en tu Nombre, les concederás lo que pidan: cumple ahora, ' +
      'oh Señor, los deseos y las peticiones de tus siervos, como mejor les convenga; y concédenos en este mundo el ' +
      'conocimiento de tu verdad, y en el venidero la vida eterna. Amén.',
  },
  grace: {
    name: 'La gracia',
    from: '2 Corintios 13, Libro de Oración Común, 1662',
    text:
      'La gracia de nuestro Señor Jesucristo, y el amor de Dios, y la comunión del Espíritu Santo, sean con todos ' +
      'nosotros para siempre. Amén.',
  },
  lutherCross: {
    name: 'En el nombre de Dios',
    from: 'Catecismo Menor de Lutero, 1529',
    text: 'En el nombre de Dios Padre, Hijo y Espíritu Santo. Amén.',
  },
  creedLuther: {
    name: 'El Credo de los Apóstoles',
    from: 'Catecismo Menor de Lutero, 1529',
    text:
      'Creo en Dios Padre todopoderoso, Creador del cielo y de la tierra. Y en Jesucristo, su único Hijo, nuestro ' +
      'Señor; que fue concebido por obra del Espíritu Santo, nació de la virgen María; padeció bajo el poder de ' +
      'Poncio Pilato, fue crucificado, muerto y sepultado; descendió a los infiernos; al tercer día resucitó de ' +
      'entre los muertos; subió a los cielos, y está sentado a la diestra de Dios Padre todopoderoso; y desde allí ' +
      'vendrá a juzgar a los vivos y a los muertos. Creo en el Espíritu Santo; la santa Iglesia cristiana, la ' +
      'comunión de los santos; el perdón de los pecados; la resurrección de la carne; y la vida perdurable. Amén.',
  },
  lutherMorning: {
    name: 'Oración de la mañana de Lutero',
    from: 'Catecismo Menor de Lutero, 1529. Traducción de Saint Central',
    text:
      'Te doy gracias, Padre celestial, por medio de Jesucristo, tu amado Hijo, porque me has guardado esta noche ' +
      'de todo mal y peligro; y te ruego que me guardes también en este día del pecado y de todo mal, para que te ' +
      'agraden todos mis actos y mi vida. Porque en tus manos me encomiendo, con mi cuerpo, mi alma y todas las ' +
      'cosas. Tu santo ángel sea conmigo, para que el maligno enemigo no tenga ningún poder sobre mí. Amén.',
  },
  lutherEvening: {
    name: 'Oración de la noche de Lutero',
    from: 'Catecismo Menor de Lutero, 1529. Traducción de Saint Central',
    text:
      'Te doy gracias, Padre celestial, por medio de Jesucristo, tu amado Hijo, porque me has guardado ' +
      'bondadosamente en este día; y te ruego que me perdones todos mis pecados, en lo que haya obrado mal, y que ' +
      'me guardes bondadosamente esta noche. Porque en tus manos me encomiendo, con mi cuerpo, mi alma y todas las ' +
      'cosas. Tu santo ángel sea conmigo, para que el maligno enemigo no tenga ningún poder sobre mí. Amén.',
  },
  copticCross: {
    name: 'En el nombre del Padre',
    from: 'Tradicional',
    text: 'En el nombre del Padre, y del Hijo, y del Espíritu Santo, un solo Dios. Amén.',
  },
  kyrie: {
    name: 'Kyrie eleison',
    from: 'Tradicional',
    text: 'Señor, ten piedad.',
  },
  publican: {
    name: 'La oración del publicano',
    from: 'Lucas 18:13, Reina-Valera 1909',
    text: 'Dios, sé propicio a mí, pecador.',
  },
  kyrieChriste: {
    name: 'Señor, ten piedad',
    from: 'Tradicional (el Kyrie)',
    text: 'Señor, ten piedad. Cristo, ten piedad. Señor, ten piedad.',
  },
  comeSpirit: {
    name: 'Ven, Espíritu Santo',
    from: 'Tradicional',
    text: 'Ven, Espíritu Santo.',
  },
  comeLordJesus: {
    name: 'Ven, Señor Jesús',
    from: 'Apocalipsis 22:20, Reina-Valera 1909',
    text: 'Amén, sea así. Ven, Señor Jesús.',
  },
  myLord: {
    name: 'Señor mío y Dios mío',
    from: 'Juan 20:28, Reina-Valera 1909',
    text: 'Señor mío, y Dios mío.',
  },
  shepherd: {
    name: 'El Señor es mi pastor',
    from: 'Salmo 23:1, adaptado de la Reina-Valera 1909',
    text: 'El Señor es mi pastor; nada me faltará.',
  },
  beStill: {
    name: 'Estad quietos',
    from: 'Salmo 46:10, Reina-Valera 1909',
    text: 'Estad quietos, y conoced que yo soy Dios.',
  },
  cleanHeart: {
    name: 'Un corazón limpio',
    from: 'Salmo 51:10, Reina-Valera 1909',
    text: 'Crea en mí, oh Dios, un corazón limpio; y renueva un espíritu recto dentro de mí.',
  },
  unbelief: {
    name: 'Ayuda mi incredulidad',
    from: 'Marcos 9:24, Reina-Valera 1909',
    text: 'Creo; ayuda mi incredulidad.',
  },
  thyWill: {
    name: 'Hágase tu voluntad',
    from: 'Del Padre nuestro, Mateo 6:10',
    text: 'Hágase tu voluntad.',
  },
  trust: {
    name: 'Una oración de confianza',
    from: 'Del Salmo 31 y Lucas 23',
    text: 'En tus manos, Señor, encomiendo mi espíritu.',
  },
  thanks: {
    name: 'Una oración de gracias',
    from: 'Escrita para Saint Central',
    text: 'Gracias, Señor, por este día y por todo lo que trae.',
  },
};

/** A prayer's name, source and words in the language chosen. */
export const prayerIn = (lang: Lang, key: PrayerKey): { name: string; from: string; text: string } =>
  lang === 'es' ? PRAYERS_ES[key] ?? PRAYERS[key] : PRAYERS[key];

/* ------------------------------ traditions and strands ------------------------------ */

export const TRADITIONS_ES: Record<TraditionId, { name: string; about: string }> = {
  catholic: { name: 'Católica', about: 'El rosario y las oraciones que los católicos aprenden de memoria.' },
  orthodox: { name: 'Ortodoxa', about: 'La cuerda de oración y las oraciones que abren todo oficio ortodoxo.' },
  anglican: { name: 'Anglicana', about: 'El rosario anglicano, usado también por metodistas y otros protestantes.' },
  lutheran: { name: 'Luterana', about: 'El orden que Lutero da para la mañana y la noche en el Catecismo Menor.' },
  coptic: { name: 'Copta ortodoxa', about: 'Señor, ten piedad, cuarenta y una veces, como en las horas coptas.' },
  shared: { name: 'Cualquier tradición', about: 'Una línea breve en cada cuenta. Elige la línea.' },
};

/** By strand id: its name, the few words under it, and what the card says at the last Amen. */
export const STRANDS_ES: Record<string, { name: string; about: string; done: string }> = {
  rosary: { name: 'El Rosario', about: 'Cinco decenas, con los misterios de hoy', done: 'El rosario entero, rezado.' },
  sorrows: { name: 'Los Siete Dolores', about: 'Siete avemarías por cada dolor de María', done: 'Los siete dolores, rezados.' },
  catholicPrayers: { name: 'Oraciones católicas', about: 'Once oraciones, una en cada cuenta', done: 'Once oraciones, rezadas.' },
  rope: { name: 'Cuerda de oración, 33 nudos', about: 'La oración de Jesús en cada nudo', done: 'Treinta y tres veces, rezada.' },
  rope100: { name: 'Cuerda de oración, 100 nudos', about: 'La oración de Jesús, una cuenta cada 25', done: 'Cien veces, rezada.' },
  trisagionPrayers: { name: 'Las oraciones del Trisagio', about: 'Las oraciones que abren todo oficio', done: 'Las oraciones iniciales, rezadas.' },
  anglican: { name: 'Rosario anglicano', about: 'Cuatro semanas de siete, 33 cuentas', done: 'Una vuelta a las cuentas, rezada.' },
  commonPrayer: { name: 'Del Libro de Oración Común', about: 'Seis oraciones de 1662, una por cuenta', done: 'Seis oraciones, rezadas.' },
  luther: { name: 'La mañana y la noche de Lutero', about: 'La cruz, el Credo, el Padrenuestro y más', done: 'Ve en paz.' },
  coptic: { name: 'Kyrie eleison, 41 veces', about: 'Señor, ten piedad, en cada cuenta', done: 'Cuarenta y una veces, rezado.' },
  simple: { name: 'Cuentas sencillas', about: 'Treinta y tres cuentas y una línea breve', done: 'Treinta y tres veces, rezada.' },
};

export const traditionIn = (lang: Lang, id: TraditionId, english: { name: string; about: string }): { name: string; about: string } =>
  lang === 'es' ? TRADITIONS_ES[id] ?? english : english;

export const strandIn = (lang: Lang, strand: Pick<Strand, 'id' | 'name' | 'about' | 'done'>): { name: string; about: string; done: string } =>
  lang === 'es' ? STRANDS_ES[strand.id] ?? strand : strand;

/* ------------------------------ where you are on a strand ------------------------------ */

export const MYSTERIES_ES: Record<MysterySet, readonly string[]> = {
  Joyful: ['La Anunciación', 'La Visitación', 'El Nacimiento', 'La Presentación', 'El Niño hallado en el Templo'],
  Sorrowful: ['La Oración en el Huerto', 'La Flagelación', 'La Coronación de espinas', 'Jesús con la cruz a cuestas', 'La Crucifixión'],
  Glorious: ['La Resurrección', 'La Ascensión', 'La Venida del Espíritu Santo', 'La Asunción', 'La Coronación de María'],
  Luminous: ['El Bautismo en el Jordán', 'Las Bodas de Caná', 'El Anuncio del Reino', 'La Transfiguración', 'La Institución de la Eucaristía'],
};

export const SORROWS_ES: readonly string[] = [
  'La profecía de Simeón',
  'La huida a Egipto',
  'El Niño Jesús perdido en el Templo',
  'María encuentra a Jesús camino del Calvario',
  'Jesús muere en la cruz',
  'María recibe el cuerpo de Jesús',
  'Jesús es puesto en el sepulcro',
];

// The same words prayers.ts counts and names the days with.
const ORD = ['First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth', 'Seventh'];
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
/** Before "Misterio" and "Dolor". */
const ORD_ES = ['Primer', 'Segundo', 'Tercer', 'Cuarto', 'Quinto', 'Sexto', 'Séptimo'];
/** Before "cuenta" and "semana". */
const ORD_ES_F = ['Primera', 'Segunda', 'Tercera', 'Cuarta', 'Quinta', 'Sexta', 'Séptima'];
const DAYS_ES = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const SET_ES: Record<MysterySet, { one: string; many: string }> = {
  Joyful: { one: 'Gozoso', many: 'Gozosos' },
  Sorrowful: { one: 'Doloroso', many: 'Dolorosos' },
  Glorious: { one: 'Glorioso', many: 'Gloriosos' },
  Luminous: { one: 'Luminoso', many: 'Luminosos' },
};

/** Every line prayers.ts can write over or under the beads, and its Spanish. */
const SAID: Record<string, string> = {
  'Begin at the cross': 'Comienza en la cruz',
  'Begin at the medal': 'Comienza en la medalla',
  'The opening prayers': 'Las oraciones iniciales',
  'For the gift of faith': 'Por el don de la fe',
  'For the gift of hope': 'Por el don de la esperanza',
  'For the gift of love': 'Por el don de la caridad',
  'Glory Be, then the closing prayer': 'Gloria, y luego la oración final',
  'In honor of Mary’s tears': 'En honor de las lágrimas de María',
  'Close at the cross': 'Termina en la cruz',
  Close: 'Final',
  'A prayer to know by heart': 'Una oración para saber de memoria',
  'One knot, one prayer': 'Un nudo, una oración',
  'The invitatory bead': 'La cuenta invitatoria',
  'Back at the invitatory bead': 'De vuelta en la cuenta invitatoria',
  'From the Book of Common Prayer': 'Del Libro de Oración Común',
  'When you rise, bless yourself with the holy cross': 'Al levantarte, santíguate con la santa cruz',
  'When you go to bed, bless yourself with the holy cross': 'Al acostarte, santíguate con la santa cruz',
  'Kneeling or standing, the Creed': 'De rodillas o de pie, el Credo',
  'Then the Lord’s Prayer': 'Luego el Padrenuestro',
  'Then this little prayer, and go to your work with joy': 'Luego esta breve oración, y ve con alegría a tu trabajo',
  'Then this little prayer, and go to sleep in peace': 'Luego esta breve oración, y duerme en paz',
  'Lord, have mercy': 'Señor, ten piedad',
  // the line over the beads
  'The Seven Sorrows of Mary': 'Los Siete Dolores de María',
  'One prayer on each bead': 'Una oración en cada cuenta',
  'Four weeks of seven': 'Cuatro semanas de siete',
  'For the morning': 'Para la mañana',
  'For the evening': 'Para la noche',
  'Swipe up, one bead at a time': 'Desliza hacia arriba, una cuenta a la vez',
};
(Object.keys(MYSTERIES) as MysterySet[]).forEach(set => {
  MYSTERIES[set].forEach((mystery, d) => {
    const english = `${ORD[d]} ${set} Mystery: ${mystery}`;
    const spanish = `${ORD_ES[d]} Misterio ${SET_ES[set].one}: ${MYSTERIES_ES[set][d]}`;
    SAID[english] = spanish;
    SAID[`After the Glory Be. ${english}`] = `Después del Gloria. ${spanish}`;
  });
  DAYS.forEach((day, i) => {
    SAID[`${set} Mysteries, for ${day}`] = `Misterios ${SET_ES[set].many}, para el ${DAYS_ES[i]}`;
  });
});
SORROWS.forEach((sorrow, d) => {
  SAID[`${ORD[d]} Sorrow: ${sorrow}`] = `${ORD_ES[d]} Dolor: ${SORROWS_ES[d]}`;
});
for (let w = 0; w < 4; w++) {
  SAID[`${ORD[w]} cruciform bead`] = `${ORD_ES_F[w]} cuenta cruciforme`;
  SAID[`${ORD[w]} week`] = `${ORD_ES_F[w]} semana`;
}
// The simple strand names the line it carries.
(Object.keys(PRAYERS) as PrayerKey[]).forEach(key => {
  const english = PRAYERS[key].name;
  if (SAID[english] === undefined && PRAYERS_ES[key]) SAID[english] = PRAYERS_ES[key].name;
});

/** A bead's place, or the line over the beads, in the language chosen. */
export const saidIn = (lang: Lang, line: string): string => (lang === 'es' ? SAID[line] ?? line : line);
/** True when a line has its Spanish (for the tests). */
export const hasSpanish = (line: string): boolean => SAID[line] !== undefined;

/** "4 of 10" in the language chosen. */
export const countIn = (lang: Lang, count: string | undefined): string | undefined =>
  lang === 'es' && count ? count.replace(' of ', ' de ') : count;

/* ------------------------------ the screen's own words ------------------------------ */

const EN = {
  chooseSet: (tradition: string, strand: string) => `${tradition}: ${strand}. Choose another prayer set`,
  swipe: 'Swipe up for the next bead',
  lower: 'Lower the prayer to show the beads',
  lift: 'Lift the prayer up to read more of it',
  dragHint: 'Drag it to any height and it stays there',
  amenDone: 'Amen.',
  readAloud: (voice: string) => `Read the prayers aloud in ${voice}’s voice`,
  listen: 'Listen',
  gettingVoice: 'Getting the voice',
  listening: 'Listening',
  voiceLabel: (voice: string) => `Voice: ${voice}. Choose a voice or a language`,
  musicLabel: 'Background music on this screen',
  music: 'Music',
  voiceMissing: 'The voice could not be fetched. It needs a connection the first time a prayer is read.',
  onEachBead: 'On each bead:',
  beginAgain: 'Begin again',
  previous: 'Previous bead',
  back: 'Back',
  amen: 'Amen',
  next: 'Next bead',
  changeLine: 'Change the line on each bead',
  change: 'Change',
  setsTitle: 'Prayer sets',
  voiceTitle: 'A voice to pray with',
  lineTitle: 'One line for each bead',
  closeList: 'Close the list',
  done: 'Done',
  language: 'Language',
  voices: 'Voice',
  voiceNote:
    'Press Listen and each bead’s prayer is read aloud as you come to it. A prayer is fetched the first time it is read, then kept on your phone.',
  spanishVoices: '',
  freeNote: 'Every prayer here is in wording old enough to be free for anyone to use. Where it comes from is written under each one.',
};

const ES: typeof EN = {
  chooseSet: (tradition, strand) => `${tradition}: ${strand}. Elegir otra serie de oraciones`,
  swipe: 'Desliza hacia arriba para la siguiente cuenta',
  lower: 'Bajar la oración para ver las cuentas',
  lift: 'Subir la oración para leer más',
  dragHint: 'Arrástrala a cualquier altura y ahí se queda',
  amenDone: 'Amén.',
  readAloud: voice => `Leer las oraciones en voz alta con la voz de ${voice}`,
  listen: 'Escuchar',
  gettingVoice: 'Buscando la voz',
  listening: 'Escuchando',
  voiceLabel: voice => `Voz: ${voice}. Elegir una voz o un idioma`,
  musicLabel: 'Música de fondo en esta pantalla',
  music: 'Música',
  voiceMissing: 'No se pudo obtener la voz. Hace falta conexión la primera vez que se lee una oración.',
  onEachBead: 'En cada cuenta:',
  beginAgain: 'Empezar de nuevo',
  previous: 'Cuenta anterior',
  back: 'Atrás',
  amen: 'Amén',
  next: 'Siguiente',
  changeLine: 'Cambiar la línea de cada cuenta',
  change: 'Cambiar',
  setsTitle: 'Series de oraciones',
  voiceTitle: 'Una voz para rezar',
  lineTitle: 'Una línea para cada cuenta',
  closeList: 'Cerrar la lista',
  done: 'Listo',
  language: 'Idioma',
  voices: 'Voz',
  voiceNote:
    'Pulsa Escuchar y la oración de cada cuenta se lee en voz alta cuando llegas a ella. Una oración se descarga la primera vez que se lee y luego se guarda en tu teléfono.',
  spanishVoices: 'En español leen Danielle y Bjorn.',
  freeNote: 'Todas las oraciones están en una redacción tan antigua que cualquiera puede usarla libremente. Bajo cada una se indica de dónde viene.',
};

export const UI: Record<Lang, typeof EN> = { en: EN, es: ES };

/** True for a language tag that means Spanish: "es", "es-MX", "es_419". */
export const isSpanishTag = (tag: unknown): boolean => typeof tag === 'string' && /^es([-_]|$)/i.test(tag);
